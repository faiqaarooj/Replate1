/**
 * RePlate Mobile Leaflet + OpenStreetMap Module (Leaflet 1.9.4)
 * - Displays markers ONLY for listings whose vendor has valid stored coordinates
 * - Never invents vendor coordinates or fabricated distances
 * - Groups multiple listings at the same vendor coordinates cleanly in one popup
 * - Handles optional browser geolocation permission (granted vs denied) gracefully
 */

import { MAP_CONFIG } from "./config.js";
import { formatMoney, formatPickupWindow } from "./formatters.js";
import { escapeHtml } from "./validators.js";

export function hasValidCoordinates(listing) {
  const lat = listing?.vendor?.latitude;
  const lng = listing?.vendor?.longitude;
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export class MobileExploreMap {
  constructor({ containerId, statusNoteEl, onSelectListing }) {
    this.containerId = containerId;
    this.statusNoteEl = statusNoteEl;
    this.onSelectListing = onSelectListing;
    this.map = null;
    this.markersLayer = null;
    this.userMarker = null;
    this.currentListings = [];
    this.geoNotice = "";
  }

  ensureInitialized() {
    if (this.map) {
      return true;
    }
    const L = window.L;
    const container = document.getElementById(this.containerId);
    if (!L || !container) {
      this._setStatus("Map library could not be initialized. Please use List view.");
      return false;
    }

    this.map = L.map(container, {
      center: MAP_CONFIG.defaultCenter,
      zoom: MAP_CONFIG.defaultZoom,
      zoomControl: true
    });

    L.tileLayer(MAP_CONFIG.tileUrl, {
      maxZoom: MAP_CONFIG.maxZoom,
      attribution: MAP_CONFIG.tileAttribution
    }).addTo(this.map);

    this.markersLayer = L.layerGroup().addTo(this.map);

    // Delegate "View details" clicks inside Leaflet popups
    container.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-map-listing-id]");
      if (!btn) return;
      const listingId = Number(btn.getAttribute("data-map-listing-id"));
      if (Number.isFinite(listingId) && typeof this.onSelectListing === "function") {
        this.onSelectListing(listingId);
      }
    });

    return true;
  }

  refreshSize() {
    if (this.map) {
      this.map.invalidateSize();
    }
  }

  updateListings(listings = [], { fitBounds = true } = {}) {
    this.currentListings = Array.isArray(listings) ? listings : [];
    if (!this.map || !this.markersLayer) {
      return;
    }

    const L = window.L;
    this.markersLayer.clearLayers();

    const mappable = this.currentListings.filter(hasValidCoordinates);
    const missingCount = this.currentListings.length - mappable.length;

    // Group listings sharing exact real vendor coordinates without altering coordinates
    const groupedByCoord = new Map();
    for (const item of mappable) {
      const key = `${item.vendor.latitude.toFixed(6)},${item.vendor.longitude.toFixed(6)}`;
      if (!groupedByCoord.has(key)) {
        groupedByCoord.set(key, {
          lat: item.vendor.latitude,
          lng: item.vendor.longitude,
          vendorName: item.vendor.business_name,
          area: item.vendor.area,
          items: []
        });
      }
      groupedByCoord.get(key).items.push(item);
    }

    const boundsPoints = [];
    for (const group of groupedByCoord.values()) {
      const marker = L.marker([group.lat, group.lng], {
        title: group.vendorName
      });
      marker.bindPopup(this._buildPopupHTML(group), { maxWidth: 270 });
      marker.addTo(this.markersLayer);
      boundsPoints.push([group.lat, group.lng]);
    }

    if (fitBounds && !this.userMarker) {
      if (boundsPoints.length === 1) {
        this.map.setView(boundsPoints[0], 14);
      } else if (boundsPoints.length > 1) {
        this.map.fitBounds(boundsPoints, { padding: [32, 32], maxZoom: 14 });
      } else {
        this.map.setView(MAP_CONFIG.defaultCenter, MAP_CONFIG.defaultZoom);
      }
    }

    this._renderSummaryStatus(mappable.length, missingCount);
  }

  requestUserLocation() {
    if (!this.ensureInitialized()) {
      return;
    }

    if (!navigator.geolocation || typeof navigator.geolocation.getCurrentPosition !== "function") {
      this.geoNotice =
        "Browser geolocation is not supported on this device. Showing default Lahore view.";
      this._updateStatusWithGeo();
      this.map.setView(MAP_CONFIG.defaultCenter, MAP_CONFIG.defaultZoom);
      return;
    }

    this._setStatus("Requesting your current location…");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords?.latitude;
        const lng = position.coords?.longitude;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          this.geoNotice = "Could not determine coordinates. Showing default Lahore view.";
          this._updateStatusWithGeo();
          return;
        }

        const L = window.L;
        if (this.userMarker) {
          this.map.removeLayer(this.userMarker);
        }
        this.userMarker = L.circleMarker([lat, lng], {
          radius: 8,
          color: "#123D32",
          weight: 2,
          fillColor: "#E6A35C",
          fillOpacity: 0.9
        })
          .addTo(this.map)
          .bindPopup("<strong>Your current location</strong>");

        this.map.setView([lat, lng], MAP_CONFIG.userLocationZoom);
        this.geoNotice = "Map centered near your current location.";
        this._updateStatusWithGeo();
      },
      (_error) => {
        this.geoNotice =
          "Location permission was not granted. Showing default Lahore map view.";
        if (this.currentListings.filter(hasValidCoordinates).length === 0) {
          this.map.setView(MAP_CONFIG.defaultCenter, MAP_CONFIG.defaultZoom);
        }
        this._updateStatusWithGeo();
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 60000
      }
    );
  }

  _buildPopupHTML(group) {
    const itemsHtml = group.items
      .map((listing) => {
        const priceStr = formatMoney(
          listing.discounted_price,
          listing.currency_code
        );
        const windowStr = formatPickupWindow(
          listing.pickup_start_at,
          listing.pickup_end_at
        );
        return `
          <div class="replate-map-popup__item">
            <div class="replate-map-popup__title">${escapeHtml(listing.title)}</div>
            <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
              <span class="replate-map-popup__price">${escapeHtml(priceStr)}</span>
              <span class="small text-muted-replate">${escapeHtml(listing.available_quantity)} left</span>
            </div>
            <div class="replate-map-popup__pickup">Pickup: ${escapeHtml(windowStr)}</div>
            <button
              type="button"
              class="btn-replate-primary btn-sm-replate w-100"
              data-map-listing-id="${escapeHtml(listing.id)}"
            >
              View listing details
            </button>
          </div>
        `;
      })
      .join("");

    return `
      <div class="replate-map-popup">
        <div class="replate-map-popup__vendor">
          ${escapeHtml(group.vendorName)} · ${escapeHtml(group.area)}
        </div>
        ${itemsHtml}
      </div>
    `;
  }

  _renderSummaryStatus(mappableCount, missingCount) {
    let baseMsg = "";
    if (this.currentListings.length === 0) {
      baseMsg = "No active listings match the current filters.";
    } else if (mappableCount === 0) {
      baseMsg =
        "Matching vendors have not added map coordinates yet. Switch to List view to inspect all listings.";
    } else if (missingCount > 0) {
      baseMsg = `Showing ${mappableCount} of ${this.currentListings.length} listings on map (${missingCount} without map coordinates — available in List view).`;
    } else {
      baseMsg =
        mappableCount === 1
          ? "Showing 1 listing with verified vendor coordinates."
          : `Showing ${mappableCount} listings with verified vendor coordinates.`;
    }

    if (this.geoNotice) {
      this._setStatus(`${this.geoNotice} ${baseMsg}`);
    } else {
      this._setStatus(baseMsg);
    }
  }

  _updateStatusWithGeo() {
    const mappable = this.currentListings.filter(hasValidCoordinates);
    this._renderSummaryStatus(
      mappable.length,
      this.currentListings.length - mappable.length
    );
  }

  _setStatus(text) {
    if (this.statusNoteEl) {
      this.statusNoteEl.textContent = text;
    }
  }
}
