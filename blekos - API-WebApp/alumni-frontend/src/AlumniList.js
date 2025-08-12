import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  Table,
  Form,
  Button,
  Pagination,
  Row,
  Col,
  Modal,
  Toast,
  ToastContainer,
} from "react-bootstrap";
import { BsPersonVcard } from "react-icons/bs";
import AlumniCVModal from "./AlumniCVModal";
import { XMLParser } from "fast-xml-parser";

const PAGE_SIZE = 4;

function AlumniList({ onUserDelete }) {
  const [alumni, setAlumni] = useState([]);
  const [showCV, setShowCV] = useState(false);
  const [selectedAlumni, setSelectedAlumni] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageCount = Math.ceil(total / PAGE_SIZE);
  const [filters, setFilters] = useState({
    name: "",
    surname: "",
    email: "",
    country: "",
    admission_year: "",
    graduation_year: "",
    current_job: "",
  });
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "",
  });
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [alumniToDeleteId, setAlumniToDeleteId] = useState(null);
  const [dataFormat, setDataFormat] = useState("json");

  const fetchAlumni = useCallback(() => {
    const params = {
      page,
      ...Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v.trim() !== "")
      ),
    };
    if (filters.graduation_year && filters.graduation_year.includes("/")) {
      const [month, year] = filters.graduation_year.split("/");
      params.graduation_month = month;
      params.graduation_year = year;
    }

    const headers = {
      Accept: dataFormat === "xml" ? "application/xml" : "application/json",
    };

    axios
      .get("http://127.0.0.1:8000/api/v1/alumni/", { params, headers })
      .then((res) => {
        if (dataFormat === "xml") {
          const parser = new XMLParser();
          const parsedData = parser.parse(res.data); // res.data είναι ένα string με XML

          let results = [];
          if (parsedData.root.results && parsedData.root.results["list-item"]) {
            results = Array.isArray(parsedData.root.results["list-item"])
              ? parsedData.root.results["list-item"]
              : [parsedData.root.results["list-item"]];
          }

          // ΝΕΟ: Helper function για ασφαλή boolean
          const asBool = (v) =>
            typeof v === "string" ? ["true", "True", "1"].includes(v) : !!v;

          results.forEach((alumnus, i) => {
            for (const key of ["phones", "socials", "employments"]) {
              if (alumnus[key] && alumnus[key]["list-item"]) {
                alumnus[key] = Array.isArray(alumnus[key]["list-item"])
                  ? alumnus[key]["list-item"]
                  : [alumnus[key]["list-item"]];
              } else {
                alumnus[key] = [];
              }
            }
            if (alumnus.admission_year)
              alumnus.admission_year = parseInt(alumnus.admission_year, 10);
            if (alumnus.degree_grade)
              alumnus.degree_grade = parseFloat(alumnus.degree_grade);

            alumnus.employments.forEach((emp) => {
              emp.is_current = asBool(emp.is_current);
              emp.related_to_studies = asBool(emp.related_to_studies);
              if (emp.employer_latitude)
                emp.employer_latitude = parseFloat(emp.employer_latitude);
              if (emp.employer_longitude)
                emp.employer_longitude = parseFloat(emp.employer_longitude);
            });

            // DEBUG LOG: Αν θες να δεις τι σου επιστρέφει
            console.log(`Alumnus[${i}] employments:`, alumnus.employments);
          });

          setAlumni(results);
          setTotal(parsedData.root.count || 0);
        } else {
          setAlumni(res.data.results || res.data);
          setTotal(
            res.data.count || (res.data.results ? res.data.results.length : 0)
          );
        }
      })
      .catch((err) => console.error("Failed to fetch alumni:", err));
  }, [filters, page, dataFormat]);

  useEffect(() => {
    fetchAlumni();
  }, [fetchAlumni]);

  const handleChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setPage(1);
  };

  const handleFormatChange = (e) => {
    setDataFormat(e.target.value);
    setPage(1);
  };

  const handleClear = () => {
    setFilters({
      name: "",
      surname: "",
      email: "",
      country: "",
      admission_year: "",
      graduation_year: "",
      current_job: "",
    });
    setPage(1);
  };

  const handleCloseAndRefresh = () => {
    setShowCV(false);
    if (alumni.length === 1 && page > 1) {
      setPage(page - 1);
    } else {
      fetchAlumni();
    }
  };

  const handleDeleteRequest = (id) => {
    setAlumniToDeleteId(id);
    setShowConfirmModal(true);
  };

  const confirmDelete = () => {
    if (!alumniToDeleteId) return;

    const token = localStorage.getItem("access");
    axios
      .delete(`http://127.0.0.1:8000/api/v1/alumni/${alumniToDeleteId}/`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then(() => {
        setNotification({
          show: true,
          message: "Entry deleted successfully.",
          type: "success",
        });

        const currentUser = localStorage.getItem("username");
        const isSelfDelete =
          selectedAlumni && selectedAlumni.user === currentUser;

        handleCloseAndRefresh();

        if (isSelfDelete) {
          onUserDelete();
        }
      })
      .catch((err) => {
        setNotification({
          show: true,
          message: "Error deleting entry.",
          type: "danger",
        });
        console.error("Delete error:", err.response);
      })
      .finally(() => {
        setShowConfirmModal(false);
        setAlumniToDeleteId(null);
      });
  };

  return (
    <div className="container-fluid mt-4">
      <ToastContainer
        position="top-end"
        className="p-3"
        style={{ zIndex: 9999 }}
      >
        <Toast
          onClose={() => setNotification({ ...notification, show: false })}
          show={notification.show}
          delay={3000}
          autohide
          bg={notification.type}
          className="text-white"
        >
          <Toast.Header>
            <strong className="me-auto">Notification</strong>
          </Toast.Header>
          <Toast.Body>{notification.message}</Toast.Body>
        </Toast>
      </ToastContainer>

      <Modal
        show={showConfirmModal}
        onHide={() => setShowConfirmModal(false)}
        centered
        size="sm"
      >
        <Modal.Header closeButton>
          <Modal.Title>Confirm Deletion</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Are you sure you want to delete this profile? This action cannot be
          undone.
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowConfirmModal(false)}
          >
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmDelete}>
            Confirm Delete
          </Button>
        </Modal.Footer>
      </Modal>

      <div className="p-3 rounded shadow-sm bg-light mb-3">
        <Row className="g-2">
          <Col>
            <Form.Control
              placeholder="Name"
              name="name"
              value={filters.name}
              onChange={handleChange}
              autoComplete="off"
            />
          </Col>
          <Col>
            <Form.Control
              placeholder="Surname"
              name="surname"
              value={filters.surname}
              onChange={handleChange}
              autoComplete="off"
            />
          </Col>
          <Col>
            <Form.Control
              placeholder="Country"
              name="country"
              value={filters.country}
              onChange={handleChange}
              autoComplete="off"
            />
          </Col>
          <Col>
            <Form.Control
              placeholder="Current Job"
              name="current_job"
              value={filters.current_job}
              onChange={handleChange}
              autoComplete="off"
            />
          </Col>
          <Col>
            <Form.Control
              placeholder="Email"
              name="email"
              value={filters.email}
              onChange={handleChange}
              autoComplete="off"
            />
          </Col>
          <Col xs="auto">
            <Button variant="outline-secondary" onClick={handleClear}>
              Clear Filters
            </Button>
          </Col>
          <Col xs="auto">
            <Form.Select value={dataFormat} onChange={handleFormatChange}>
              <option value="json">JSON</option>
              <option value="xml">XML</option>
            </Form.Select>
          </Col>
        </Row>
      </div>
      <Table
        bordered
        hover
        responsive
        className="bg-white shadow-sm rounded w-100"
      >
        <thead className="table-primary">
          <tr>
            <th>Name</th>
            <th>Surname</th>
            <th>Country</th>
            <th>Current Job</th>
            <th>Email</th>
            <th>CV</th>
          </tr>
        </thead>
        <tbody>
          {alumni.length > 0 ? (
            alumni.map((a) => {
              const currentJob = a.employments?.find((e) => e.is_current);
              return (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td>{a.surname}</td>
                  <td>{a.address_country}</td>
                  <td>
                    {currentJob ? (
                      <>
                        <div>{currentJob.field_name}</div>
                        <div style={{ fontSize: "0.9em", color: "#888" }}>
                          {currentJob.employer}
                        </div>
                      </>
                    ) : (
                      <span></span>
                    )}
                  </td>
                  <td>
                    <a href={`mailto:${a.email}`}>{a.email}</a>
                  </td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline-primary"
                      title="View CV"
                      onClick={() => {
                        setSelectedAlumni(a);
                        setShowCV(true);
                      }}
                    >
                      <BsPersonVcard />
                    </Button>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={9} style={{ textAlign: "center" }}>
                No alumni found.
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <div className="d-flex justify-content-between align-items-center">
        <small className="text-muted">
          Showing {alumni.length} of {total} alumni
        </small>
        <Pagination>
          <Pagination.Prev
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          />
          {[...Array(pageCount)].map((_, idx) => (
            <Pagination.Item
              key={idx + 1}
              active={page === idx + 1}
              onClick={() => setPage(idx + 1)}
            >
              {idx + 1}
            </Pagination.Item>
          ))}
          <Pagination.Next
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            disabled={page === pageCount}
          />
        </Pagination>
      </div>

      {selectedAlumni && (
        <AlumniCVModal
          alumni={selectedAlumni}
          show={showCV}
          onHide={handleCloseAndRefresh}
          onDelete={handleDeleteRequest}
        />
      )}
    </div>
  );
}

export default AlumniList;
