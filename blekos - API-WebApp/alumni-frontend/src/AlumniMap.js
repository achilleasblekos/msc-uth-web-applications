// src/AlumniMap.js
import React, { useEffect, useState } from "react";
import axios from "axios";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-markercluster";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./styles.min.css";

import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
});
L.Marker.prototype.options.icon = DefaultIcon;

function AlumniMap() {
  const [alumni, setAlumni] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios
      .get("http://127.0.0.1:8000/api/v1/alumni/all")
      .then((response) => {
        const alumniWithCurrentJob = (
          response.data.results || response.data
        ).map((a) => {
          const current = a.employments?.find((e) => e.is_current);
          return { ...a, currentEmployment: current };
        });
        setAlumni(
          alumniWithCurrentJob.filter(
            (a) =>
              a.currentEmployment &&
              a.currentEmployment.employer_latitude &&
              a.currentEmployment.employer_longitude
          )
        );
        setLoading(false);
      })
      .catch((error) => {
        console.error("API error:", error);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading map...</div>;

  // Αυτά τα props κάνουν το zoom όσο θες.
  return (
    <div style={{ width: "100vw", height: "calc(100vh - 50px)" }}>
      <MapContainer
        center={[20, 0]} // κέντρο παγκόσμιο
        zoom={2}
        minZoom={2}
        maxZoom={18}
        style={{ width: "100%", height: "100%" }}
        worldCopyJump={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MarkerClusterGroup>
          {alumni.map((a) => (
            <Marker
              key={a.id}
              position={[
                parseFloat(a.currentEmployment.employer_latitude),
                parseFloat(a.currentEmployment.employer_longitude),
              ]}
            >
              <Popup>
                <b>
                  {a.name} {a.surname}
                </b>
                <br />
                {a.currentEmployment.employer}
                <br />
                {a.currentEmployment.field_name}
                <br />
                <a href={`mailto:${a.email}`}>{a.email}</a>
              </Popup>
            </Marker>
          ))}
        </MarkerClusterGroup>
      </MapContainer>
    </div>
  );
}

export default AlumniMap;
