import React, { useEffect, useState } from "react";
import axios from "axios";
import { Chart } from "react-google-charts";

function ChartPage() {
  const [countryData, setCountryData] = useState([["Country", "Count"]]);
  const [yearData, setYearData] = useState([["Admission Year", "Count"]]);
  const [gradeData, setGradeData] = useState([["Degree Grade Range", "Count"]]);

  useEffect(() => {
    axios.get("http://127.0.0.1:8000/api/v1/alumni/all").then((response) => {
      const alumni = response.data.results || response.data;

      const byCountry = {};

      const byYear = {};

      const gradeBins = [
        { label: "6.0 – 6.9", min: 6.0, max: 6.99 },
        { label: "7.0 – 7.9", min: 7.0, max: 7.99 },
        { label: "8.0 – 8.9", min: 8.0, max: 8.99 },
        { label: "9.0 – 10.0", min: 9.0, max: 10.0 },
      ];
      const gradeCounts = Array(gradeBins.length).fill(0);

      alumni.forEach((a) => {
        byCountry[a.address_country] = (byCountry[a.address_country] || 0) + 1;
        byYear[a.admission_year] = (byYear[a.admission_year] || 0) + 1;
        const grade = parseFloat(a.degree_grade);
        gradeBins.forEach((bin, idx) => {
          if (grade >= bin.min && grade <= bin.max) gradeCounts[idx]++;
        });
      });

      setCountryData([["Country", "Count"], ...Object.entries(byCountry)]);
      setYearData([["Admission Year", "Count"], ...Object.entries(byYear)]);
      const gradeRows = gradeBins.map((bin, i) => [bin.label, gradeCounts[i]]);
      setGradeData([["Degree Grade Range", "Count"], ...gradeRows]);
    });
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <Chart
        chartType="PieChart"
        width="100%"
        height="400px"
        data={countryData}
        options={{
          title: "Alumni by Country",
        }}
      />

      <Chart
        chartType="ColumnChart"
        width="100%"
        height="400px"
        data={yearData}
        options={{
          title: "Alumni by Admission Year",
          legend: { position: "none" },
        }}
      />

      <Chart
        chartType="ColumnChart"
        width="100%"
        height="400px"
        data={gradeData}
        options={{
          title: "Alumni by Degree Grade (Ranges)",
          legend: { position: "none" },
          hAxis: { title: "Degree Grade Range" },
          colors: ["#0275d8"],
        }}
      />
    </div>
  );
}

export default ChartPage;
