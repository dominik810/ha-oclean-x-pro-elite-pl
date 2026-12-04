"""Local, opt-in HA diagnostic export, using only aggregate technical fields."""

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import DOMAIN


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: ConfigEntry) -> dict:
    coordinator = hass.data[DOMAIN][entry.entry_id]
    return {
        "interval_seconds": coordinator.poll_interval_seconds,
        "minimum_session_seconds": coordinator.min_session_seconds,
        "polls_since_setup": dict(coordinator.poll_counts),
        "last_result": coordinator.sync_result,
        "last_error_type": coordinator.last_poll_error,
        "last_elapsed_seconds": coordinator.last_elapsed_seconds,
        "pending_recorder_hours": len(coordinator.history.pending_hours),
    }
