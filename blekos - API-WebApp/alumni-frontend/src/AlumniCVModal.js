import React, { useState } from "react";
import {
  Modal,
  Button,
  Table,
  ListGroup,
  Toast,
  ToastContainer,
} from "react-bootstrap";
import AlumniEditModal from "./AlumniEditModal";
import axios from "axios";

function AlumniCVModal({ alumni, show, onHide, onDelete }) {
  const [showEditModal, setShowEditModal] = useState(false);

  // State για την ειδοποίηση (Toast)
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "",
  });
  // State για τα σφάλματα που έρχονται από τον server
  const [serverErrors, setServerErrors] = useState({});

  if (!alumni) return null;

  const handleEditClick = () => {
    setServerErrors({}); // Καθαρίζει παλιά σφάλματα
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    // Αν το modal έκλεισε μετά από επιτυχή αποθήκευση, κλείσε και το κυρίως modal
    if (notification.type === "success") {
      onHide();
    }
  };

  function formatMonthYear(dateStr) {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear();
  }

  const handleSave = (id, updatedData) => {
    const token = localStorage.getItem("access");
    setServerErrors({});

    axios
      .put(`http://127.0.0.1:8000/api/v1/alumni/${id}/`, updatedData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })
      .then(() => {
        setNotification({
          show: true,
          message: "Profile updated successfully!",
          type: "success",
        });
        setTimeout(() => {
          handleCloseEditModal();
        }, 2000);
      })
      .catch((err) => {
        if (err.response && err.response.data) {
          setServerErrors(err.response.data);
          setNotification({
            show: true,
            message: "Please check the fields marked in red.",
            type: "danger",
          });
        } else {
          setNotification({
            show: true,
            message: "An unexpected error occurred. Please try again.",
            type: "danger",
          });
        }
      });
  };

  return (
    <>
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

      <Modal show={show} onHide={onHide} size="lg" centered scrollable>
        <Modal.Header closeButton>
          <Modal.Title>
            Alumni CV: {alumni.name} {alumni.surname}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Table borderless size="sm">
            <tbody>
              <tr>
                <td>
                  <b>Email</b>
                </td>
                <td>
                  <a href={`mailto:${alumni.email}`}>{alumni.email}</a>
                </td>
              </tr>
              <tr>
                <td>
                  <b>Website</b>
                </td>
                <td>
                  {alumni.website ? (
                    <a
                      href={alumni.website}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {alumni.website}
                    </a>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
              <tr>
                <td>
                  <b>Admission Year</b>
                </td>
                <td>{alumni.admission_year || "-"}</td>
              </tr>
              <tr>
                <td>
                  <b>Graduation Date</b>
                </td>
                <td>{formatMonthYear(alumni.graduation_date) || "-"}</td>
              </tr>
              <tr>
                <td>
                  <b>Degree Grade</b>
                </td>
                <td>{alumni.degree_grade || "-"}</td>
              </tr>
              <tr>
                <td>
                  <b>Country</b>
                </td>
                <td>{alumni.address_country || "-"}</td>
              </tr>
              <tr>
                <td>
                  <b>Phones</b>
                </td>
                <td>
                  {alumni.phones?.length
                    ? alumni.phones.map((p, i) => (
                        <div key={i}>
                          {p.type}: {p.number}
                        </div>
                      ))
                    : "-"}
                </td>
              </tr>
              <tr>
                <td>
                  <b>Social Media</b>
                </td>
                <td>
                  {alumni.socials && alumni.socials.length > 0
                    ? alumni.socials.map((item, idx) => (
                        <div key={item.id || idx}>
                          {item.type}:{" "}
                          <a
                            href={
                              item.url && item.url.startsWith("http")
                                ? item.url
                                : "https://" + item.url
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {item.url}
                          </a>
                        </div>
                      ))
                    : "-"}
                </td>
              </tr>
            </tbody>
          </Table>
          <hr />
          <h6>Employments</h6>
          {alumni.employments?.length ? (
            <ListGroup variant="flush">
              {alumni.employments.map((job, i) => (
                <ListGroup.Item key={i}>
                  <div>
                    <b>Company:</b> {job.employer}{" "}
                    {job.site && (
                      <>
                        [
                        <a
                          href={job.site}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {job.site}
                        </a>
                        ]
                      </>
                    )}
                  </div>
                  <div>
                    <b>Position:</b> {job.field_name}{" "}
                    {job.related_to_studies && (
                      <span
                        className="badge bg-success ms-2"
                        style={{ fontSize: "0.8em" }}
                      >
                        Related to studies
                      </span>
                    )}{" "}
                    {(job.is_current ||
                      job.period?.to === "Present" ||
                      job.period_to === "Present") && (
                      <span
                        className="badge bg-info ms-2"
                        style={{ fontSize: "0.8em" }}
                      >
                        Current Job
                      </span>
                    )}
                  </div>
                  <div>
                    <b>Period:</b> {formatMonthYear(job.period_from)} &mdash;{" "}
                    {formatMonthYear(job.period_to) || "Present"}
                  </div>
                  <div>
                    <b>Employer location:</b> {job.employer_latitude},{" "}
                    {job.employer_longitude}
                  </div>
                </ListGroup.Item>
              ))}
            </ListGroup>
          ) : (
            <i>No employment records.</i>
          )}
        </Modal.Body>
        <Modal.Footer>
          {localStorage.getItem("username") &&
            (localStorage.getItem("username") === alumni.user ||
              localStorage.getItem("is_admin") === "true") && (
              <>
                <Button variant="warning" onClick={handleEditClick}>
                  Edit
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    onDelete(alumni.id);
                  }}
                >
                  Delete
                </Button>
              </>
            )}
          <Button variant="secondary" onClick={onHide}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      <AlumniEditModal
        show={showEditModal}
        alumni={alumni}
        onHide={handleCloseEditModal}
        onSave={handleSave}
        serverErrors={serverErrors}
      />
    </>
  );
}

export default AlumniCVModal;
