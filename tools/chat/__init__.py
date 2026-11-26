"""The agent drawer's server half (ADR 0048), ported from SunDog's `dash/src/lib/chat/` to stdlib Python and
served by tools/serve.py as /api/chat/... Its hard rules are in tools/AGENTS.md ("Agent drawer"); each module's
header names its SunDog source. Code names keep SunDog's "chat"; the owner reads "agent"."""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
