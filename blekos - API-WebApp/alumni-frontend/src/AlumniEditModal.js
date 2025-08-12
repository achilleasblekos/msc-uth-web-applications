import React, { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";

function AlumniEditModal({ show, alumni, onHide, onSave, serverErrors }) {
  const [formData, setFormData] = useState({
    name: "",
    surname: "",
    email: "",
    website: "",
    admission_year: "",
    graduation_date: "",
    degree_grade: "",
    origin_region: "",
    origin_city: "",
    address_street: "",
    address_number: "",
    address_city: "",
    address_zip: "",
    address_country: "",
    phones: [],
    socials: [],
    employments: [],
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (show) {
      setFormData({
        name: alumni.name || "",
        surname: alumni.surname || "",
        email: alumni.email || "",
        website: alumni.website || "",
        admission_year: alumni.admission_year || "",
        graduation_date: alumni.graduation_date || "",
        degree_grade: alumni.degree_grade || "",
        origin_region: alumni.origin_region || "",
        origin_city: alumni.origin_city || "",
        address_street: alumni.address_street || "",
        address_number: alumni.address_number || "",
        address_city: alumni.address_city || "",
        address_zip: alumni.address_zip || "",
        address_country: alumni.address_country || "",
        phones: alumni.phones ? [...alumni.phones] : [],
        socials: alumni.socials ? [...alumni.socials] : [],
        employments: alumni.employments ? [...alumni.employments] : [],
      });
      setErrors({});
    }
  }, [alumni, show]);

  useEffect(() => {
    setErrors(serverErrors || {});
  }, [serverErrors]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      const newErrors = { ...errors };
      delete newErrors[name];
      setErrors(newErrors);
    }
  };

  const updateListItem = (list, index, field, value) => {
    const updated = [...formData[list]];
    updated[index][field] = value;
    setFormData((prev) => ({ ...prev, [list]: updated }));
    if (errors[list] && errors[list][index] && errors[list][index][field]) {
      const newErrors = { ...errors };
      delete newErrors[list][index][field];
      if (Object.keys(newErrors[list][index]).length === 0) {
        delete newErrors[list][index];
      }
      setErrors(newErrors);
    }
  };

  const addListItem = (list, defaultItem) => {
    setFormData((prev) => ({ ...prev, [list]: [...prev[list], defaultItem] }));
  };

  const removeListItem = (list, index) => {
    const updated = [...formData[list]];
    updated.splice(index, 1);
    setFormData((prev) => ({ ...prev, [list]: updated }));
  };

  const patchURLs = (arr, field) =>
    arr.map((obj) => ({
      ...obj,
      [field]:
        obj[field] && obj[field].length > 0 && !/^https?:\/\//i.test(obj[field])
          ? "https://" + obj[field]
          : obj[field],
    }));

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = "Name is required.";
    if (!formData.surname.trim()) newErrors.surname = "Surname is required.";
    if (!formData.email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Email address is invalid.";
    }

    if (!formData.admission_year) {
      newErrors.admission_year = "Admission year is required.";
    } else if (!/^\d{4}$/.test(formData.admission_year)) {
      newErrors.admission_year = "Please enter a valid 4-digit year.";
    }

    if (formData.degree_grade) {
      const grade = parseFloat(formData.degree_grade);
      if (isNaN(grade) || grade < 5 || grade > 10) {
        newErrors.degree_grade = "Please enter a valid grade between 5 and 10.";
      }
    }

    if (formData.graduation_date && formData.admission_year) {
      const gradYear = new Date(formData.graduation_date).getFullYear();
      if (!isNaN(gradYear) && gradYear < formData.admission_year) {
        newErrors.graduation_date =
          "Graduation year cannot be before the admission year.";
      }
    }

    const employmentErrors = [];
    formData.employments.forEach((emp, index) => {
      const empError = {};
      if (!emp.employer.trim())
        empError.employer = "Employer name is required.";
      if (!emp.field_name.trim())
        empError.field_name = "Field name is required.";
      if (!emp.period_from) empError.period_from = "Start date is required.";

      if (emp.employer_latitude) {
        const lat = parseFloat(emp.employer_latitude);
        if (isNaN(lat) || lat < -90 || lat > 90) {
          empError.employer_latitude =
            "Latitude must be a number between -90 and 90.";
        }
      }

      if (emp.employer_longitude) {
        const lon = parseFloat(emp.employer_longitude);
        if (isNaN(lon) || lon < -180 || lon > 180) {
          empError.employer_longitude =
            "Longitude must be a number between -180 and 180.";
        }
      }

      if (Object.keys(empError).length > 0) {
        employmentErrors[index] = empError;
      }
    });

    if (employmentErrors.length > 0) {
      newErrors.employments = employmentErrors;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }
    const dataToSubmit = JSON.parse(JSON.stringify(formData));
    if (dataToSubmit.admission_year === "") {
      dataToSubmit.admission_year = null;
    }
    if (dataToSubmit.graduation_date === "") {
      dataToSubmit.graduation_date = null;
    }
    dataToSubmit.employments = dataToSubmit.employments.map((emp) => ({
      ...emp,
      period_from: emp.period_from || null,
      period_to: emp.period_to || null,
    }));
    const finalData = {
      ...dataToSubmit,
      employments: patchURLs(dataToSubmit.employments, "site"),
      socials: patchURLs(dataToSubmit.socials, "url"),
    };
    onSave(alumni.id, finalData);
  };

  const handleIsCurrentChange = (e, index) => {
    const isChecked = e.target.checked;
    const updatedEmployments = [...formData.employments];

    updatedEmployments[index].is_current = isChecked;

    if (isChecked) {
      updatedEmployments[index].period_to = "";
    }

    setFormData((prev) => ({
      ...prev,
      employments: updatedEmployments,
    }));
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title>
          Edit Alumni: {alumni?.name} {alumni?.surname}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form noValidate onSubmit={handleSubmit}>
          {[
            "name",
            "surname",
            "email",
            "website",
            "admission_year",
            "graduation_date",
            "degree_grade",
            "origin_region",
            "origin_city",
            "address_street",
            "address_number",
            "address_city",
            "address_zip",
            "address_country",
          ].map((field) => (
            <Form.Group key={field} className="mb-3">
              <Form.Label>{field.replace(/_/g, " ").toUpperCase()}</Form.Label>
              <Form.Control
                name={field}
                value={formData[field] || ""}
                onChange={handleChange}
                isInvalid={!!errors[field]}
              />
              <Form.Control.Feedback type="invalid">
                {errors[field]}
              </Form.Control.Feedback>
            </Form.Group>
          ))}

          <h5>Phones</h5>
          {formData.phones.map((phone, i) => (
            <div key={i} className="border p-3 mb-3 rounded">
              <Form.Group className="mb-2">
                <Form.Label>Type</Form.Label>
                <Form.Select
                  value={phone.type}
                  onChange={(e) =>
                    updateListItem("phones", i, "type", e.target.value)
                  }
                  isInvalid={!!(errors.phones && errors.phones[i]?.type)}
                >
                  <option value="Mobile">Mobile</option>
                  <option value="Landline">Landline</option>
                </Form.Select>
                <Form.Control.Feedback type="invalid">
                  {errors.phones && errors.phones[i]?.type}
                </Form.Control.Feedback>
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Number</Form.Label>
                <Form.Control
                  value={phone.number}
                  onChange={(e) =>
                    updateListItem("phones", i, "number", e.target.value)
                  }
                  isInvalid={!!(errors.phones && errors.phones[i]?.number)}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.phones && errors.phones[i]?.number}
                </Form.Control.Feedback>
              </Form.Group>
              <Button
                variant="outline-danger"
                size="sm"
                onClick={() => removeListItem("phones", i)}
              >
                Remove Phone
              </Button>
            </div>
          ))}
          <Button
            variant="outline-primary"
            onClick={() =>
              addListItem("phones", { type: "Mobile", number: "" })
            }
            className="mb-4"
          >
            Add Phone
          </Button>

          <h5>Social Media</h5>
          {formData.socials.map((social, i) => (
            <div key={i} className="border p-3 mb-3 rounded">
              <Form.Group className="mb-2">
                <Form.Label>Type</Form.Label>
                <Form.Control
                  value={social.type}
                  onChange={(e) =>
                    updateListItem("socials", i, "type", e.target.value)
                  }
                  isInvalid={!!(errors.socials && errors.socials[i]?.type)}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.socials && errors.socials[i]?.type}
                </Form.Control.Feedback>
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>URL</Form.Label>
                <Form.Control
                  value={social.url}
                  onChange={(e) =>
                    updateListItem("socials", i, "url", e.target.value)
                  }
                  isInvalid={!!(errors.socials && errors.socials[i]?.url)}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.socials && errors.socials[i]?.url}
                </Form.Control.Feedback>
              </Form.Group>
              <Button
                variant="outline-danger"
                size="sm"
                onClick={() => removeListItem("socials", i)}
              >
                Remove Social
              </Button>
            </div>
          ))}
          <Button
            variant="outline-primary"
            onClick={() => addListItem("socials", { type: "", url: "" })}
            className="mb-4"
          >
            Add Social
          </Button>

          <h5>Employments</h5>
          {formData.employments.map((emp, i) => (
            <div key={i} className="border p-3 mb-3 rounded">
              {[
                "employer",
                "site",
                "field_name",
                "period_from",
                "period_to",
                "employer_latitude",
                "employer_longitude",
              ].map((field) => (
                <Form.Group key={field + i} className="mb-2">
                  <Form.Label>{field.replace(/_/g, " ")}</Form.Label>
                  <Form.Control
                    value={emp[field] || ""}
                    onChange={(e) =>
                      updateListItem("employments", i, field, e.target.value)
                    }
                    isInvalid={
                      !!(errors.employments && errors.employments[i]?.[field])
                    }
                    disabled={field === "period_to" && emp.is_current}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.employments && errors.employments[i]?.[field]}
                  </Form.Control.Feedback>
                </Form.Group>
              ))}
              <Form.Group className="mb-2">
                <Form.Check
                  type="checkbox"
                  label="Is Current"
                  checked={emp.is_current || false}
                  onChange={(e) => handleIsCurrentChange(e, i)}
                />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Check
                  type="checkbox"
                  label="Related to Studies"
                  checked={emp.related_to_studies || false}
                  onChange={(e) =>
                    updateListItem(
                      "employments",
                      i,
                      "related_to_studies",
                      e.target.checked
                    )
                  }
                />
              </Form.Group>
              <Button
                variant="outline-danger"
                size="sm"
                onClick={() => removeListItem("employments", i)}
              >
                Remove Employment
              </Button>
            </div>
          ))}
          <Button
            variant="outline-primary"
            onClick={() =>
              addListItem("employments", {
                employer: "",
                site: "",
                field_name: "",
                period_from: "",
                period_to: "",
                employer_latitude: "",
                employer_longitude: "",
                is_current: false,
                related_to_studies: false,
              })
            }
            className="mb-4"
          >
            Add Employment
          </Button>

          <div className="text-end">
            <Button type="submit" variant="success">
              Save Changes
            </Button>
          </div>
        </Form>
      </Modal.Body>
    </Modal>
  );
}

export default AlumniEditModal;
