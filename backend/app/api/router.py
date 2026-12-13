"""Collects every route module under /api/v1. Add new routers here."""

from fastapi import APIRouter

from app.api.routes import agents, console, health, posts

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
api_router.include_router(agents.router)
api_router.include_router(posts.router)
api_router.include_router(console.router)
