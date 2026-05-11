let map;
let userLat;
let userLon;
let userMarker;

function getLocation() {
  navigator.geolocation.getCurrentPosition(position => {

    userLat = position.coords.latitude;
    userLon = position.coords.longitude;

    initMap(userLat, userLon);
    fetchCafes(userLat, userLon);

  }, () => alert("Location access denied"));
}

async function fetchCafes(lat, lon) {

  const query = `
  [out:json][timeout:25];
  (
    node["amenity"="cafe"](around:8000, ${lat}, ${lon});
    way["amenity"="cafe"](around:8000, ${lat}, ${lon});
    relation["amenity"="cafe"](around:8000, ${lat}, ${lon});
  );
  out center;
  `;

const url = "https://overpass.kumi.systems/api/interpreter";

  const container = document.querySelector(".cards");
  container.innerHTML = "<p>🔄 Searching cafes nearby...</p>";

  try {

    const response = await fetch(url, {
      method: "POST",
      body: query
    });

    if (!response.ok) {
      throw new Error("Server error");
    }

    const data = await response.json();

    if (!data.elements || data.elements.length === 0) {
      container.innerHTML = "<p>😕 No cafes found in this area</p>";
      return;
    }

    displayCards(data.elements);

  } catch (error) {

    container.innerHTML = `
      <p style="color:red;">
        ⚠️ Unable to fetch cafes right now.<br>
        Please try again in a few seconds.
      </p>
    `;

    console.error("Fetch error:", error);
  }
}

function displayCards(cafes) {

  const container = document.querySelector(".cards");
  container.innerHTML = "";

  if (cafes.length === 0) {
    container.innerHTML = "<p>No cafes found nearby ☹️</p>";
    return;
  }

  // Add distance to each cafe
  cafes.forEach(cafe => {
    cafe.distance = calculateDistance(
      userLat,
      userLon,
      cafe.lat,
      cafe.lon
    );
  });

  // 🔥 Sort by nearest
  cafes.sort((a, b) => a.distance - b.distance);

  cafes.forEach(cafe => {

    const card = document.createElement("div");
    card.className = "location-card";

  card.innerHTML = `
  <h3>${cafe.tags.name || "Unnamed Cafe"}</h3>
  <p>📏 ${cafe.distance} km away</p>
  <button onclick='openDirections(${cafe.lat}, ${cafe.lon})'>🧭 Get Directions</button>
  <button onclick='saveCafe(${JSON.stringify(cafe)})'>❤️ Save</button>
`;

    container.appendChild(card);

    card.querySelector(".save-btn").addEventListener("click", () => {
  saveCafe(cafe);
});

    // Add marker to map
    if (map) {
      L.marker([cafe.lat, cafe.lon])
        .addTo(map)
        .bindPopup(`${cafe.tags?.name || "Cafe"}<br>${cafe.distance} km away`);
    }

  });
}
function openDirections(destLat, destLon) {

  const url = `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLon}`;

  window.open(url, "_blank");

}
function initMap(lat, lon) {

  if (map) {
    map.remove();
  }

  map = L.map('map').setView([lat, lon], 14);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap'
  }).addTo(map);

  userMarker = L.marker([lat, lon])
    .addTo(map)
    .bindPopup("You are here")
    .openPopup();
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;

  const a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI/180) *
    Math.cos(lat2 * Math.PI/180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return (R * c).toFixed(2);
}

function saveCafe(cafe) {

  let saved = JSON.parse(localStorage.getItem("savedCafes") || "[]");

  if (!saved.find(c => c.id === cafe.id)) {
    saved.push(cafe);
    localStorage.setItem("savedCafes", JSON.stringify(saved));
    alert("Cafe saved ❤️");
  } else {
    alert("Already saved!");
  }
}

function showSaved() {

  const container = document.querySelector(".cards");
  container.innerHTML = "";

  const saved = JSON.parse(localStorage.getItem("savedCafes") || "[]");

  if (saved.length === 0) {
    container.innerHTML = "<p>No saved cafes yet 😢</p>";
    return;
  }

  saved.forEach(cafe => {

    const card = document.createElement("div");
    card.className = "location-card";

    card.innerHTML = `
      <h3>${cafe.tags.name || "Unnamed Cafe"}</h3>
      <p>📏 ${cafe.distance} km away</p>
    `;

    container.appendChild(card);
  });
}