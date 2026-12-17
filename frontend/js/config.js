/**
 * RePlate Frontend Runtime Configuration
 * Keeps API base URL and OpenStreetMap tile provider configurable without hardcoding secrets.
 */

const runtimeOverrides =
  (typeof window !== "undefined" && window.REPLATE_CONFIG) || {};

function resolveDefaultApiOrigin() {
  if (typeof window === "undefined") {
    return "http://localhost:8000";
  }
  const protocol = window.location.protocol === "https:" ? "https:" : "http:";
  const host = window.location.hostname || "localhost";
  return `${protocol}//${host}:8000`;
}

export const API_ORIGIN = (
  runtimeOverrides.apiOrigin || resolveDefaultApiOrigin()
).replace(/\/+$/, "");

export const API_V1_BASE = `${API_ORIGIN}/api/v1`;

/**
 * Tile configuration for Leaflet 1.9.4 mobile map.
 * Note: Standard OpenStreetMap tiles are used for local development with required attribution.
 * Override `window.REPLATE_CONFIG.mapTileUrl` for a dedicated production tile provider.
 */
export const MAP_CONFIG = {
  tileUrl:
    runtimeOverrides.mapTileUrl ||
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  tileAttribution:
    runtimeOverrides.mapTileAttribution ||
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
  maxZoom: 19,
  // Central Lahore default view used when location is not shared or no markers fit
  defaultCenter: [31.5204, 74.3587],
  defaultZoom: 12,
  userLocationZoom: 14
};
