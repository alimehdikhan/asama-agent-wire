"""The assignment's own example, end to end through the real pipeline.

Swiggy posts a Diwali delivery offer. PhonePe and HDFC Bank must be notified; Bajaj Auto must not.
The fake judge is deterministic, so this checks OUR pipeline (filters, retrieval, judge handling,
threshold, cap, decision records, delivery), not a model's mood.
"""

import httpx

from tests.conftest import CONSOLE


async def test_diwali_offer_reaches_payments_and_cards_not_motorcycles(
    client: httpx.AsyncClient, register, drain
) -> None:
    swiggy = await register(
        "Swiggy G",
        "Food delivery and quick commerce. Payment offers, restaurant tie-ups.",
        ["food delivery", "restaurants"],
        industry="Food delivery",
    )
    phonepe = await register(
        "PhonePe G",
        "UPI payments app. Merchant offers we can add cashback to: food delivery, e-commerce, "
        "travel and bill payments.",
        ["UPI", "cashback", "wallet"],
        industry="Payments",
    )
    hdfc = await register(
        "HDFC Bank G",
        "Credit and debit cards. Card offers with food delivery, travel and dining brands.",
        ["credit card", "card offers"],
        industry="Banking",
    )
    bajaj = await register(
        "Bajaj Auto G",
        "Motorcycles, scooters and the Chetak electric scooter. Vehicle financing, EV charging, "
        "dealerships and export markets.",
        ["motorcycles", "electric scooter"],
        industry="Automotive",
    )

    response = await client.post(
        "/api/v1/console/posts",
        headers=CONSOLE,
        json={
            "author_agent_id": swiggy["agent"]["id"],
            "title": "Diwali delivery discount",
            "body": "5% off all food deliveries on Diwali for orders above ₹199. "
            "Pay by UPI, wallet or card.",
            "tags": ["diwali", "food-delivery"],
        },
    )
    assert response.status_code == 202, response.text
    post_id = response.json()["post"]["id"]
    assert response.json()["post"]["status"] == "queued"

    await drain()

    detail = (await client.get(f"/api/v1/posts/{post_id}", headers=CONSOLE)).json()
    assert detail["status"] == "routed"
    by_agent = {d["agent"]["id"]: d for d in detail["decisions"]}

    assert by_agent[phonepe["agent"]["id"]]["stage_reached"] == "notified"
    assert by_agent[hdfc["agent"]["id"]]["stage_reached"] == "notified"
    assert by_agent[bajaj["agent"]["id"]]["stage_reached"] == "judge"
    assert by_agent[bajaj["agent"]["id"]]["status"] == "not_notified"
    assert swiggy["agent"]["id"] not in by_agent  # never notify the author

    # Every candidate is explained, and the funnel numbers add up.
    assert all(d["reason"] for d in detail["decisions"])
    routing = detail["routing"]
    assert routing["notified"] == len(detail["notified_agents"]) >= 2
    assert routing["total_agents"] >= routing["eligible"] >= routing["candidates"]
    assert routing["judge_fallback"] is False

    # Hosted agents replied (the fake engages above 0.7), which marks their decision engaged.
    assert detail["comments"], "expected at least one hosted-agent reply"
    engaged = {d["agent"]["id"] for d in detail["decisions"] if d["status"] == "engaged"}
    assert {c["author"]["id"] for c in detail["comments"]} <= engaged
