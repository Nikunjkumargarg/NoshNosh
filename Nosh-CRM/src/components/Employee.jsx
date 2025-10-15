import React, { useEffect, useState } from "react";
import { NOSH_DASHBOARDS_BASE_URL } from "../config/apiConfig";
import { v4 as uuidv4 } from "uuid";
import "../styles/Employee.css";
const EmployeeHome = () => {
  const [employees, setEmployees] = useState([]);
  const [parts, setParts] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [selectedPart, setSelectedPart] = useState("");
  const [quantity, setQuantity] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [requests, setRequests] = useState([]);
  const [reason, setReason] = useState("");
  const [partsToReturn, setPartsToReturn] = useState("");
  const [version, setVersion] = useState("");
  const [reload, setReload] = useState(false);

  // ✅ Fetch employees + inventory
  const fetchInitialData = async () => {
    try {
      console.log("yes it is coming");
      // fetch employees
      const employeeResponse = await fetch(
        `${NOSH_DASHBOARDS_BASE_URL}/inventory-employee`,
        {
          method: "GET",
          headers: {
            "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
          },
        }
      );
      const employeesData = await employeeResponse.json();
      console.log("employeeData", employeesData);
      if (employeeResponse.ok) {
        setEmployees(employeesData);
      } else {
        console.error("Failed employees fetch", employeesData);
        window.alert("Failed to fetch employees");
      }

      // fetch inventory
      const inventoryResponse = await fetch(
        `${NOSH_DASHBOARDS_BASE_URL}/inventory_upload_csv`,
        {
          method: "GET",
          headers: {
            "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
          },
        }
      );
      const inventoryData = await inventoryResponse.json();
      console.log("inventoryData", inventoryData);
      if (inventoryResponse.ok) {
        const filtered = inventoryData.filter(
          (x) => x.accessorySalcompNumber !== "cities"
        );
        setParts(filtered);
      } else {
        console.error("Failed inventory fetch", inventoryData);
        window.alert("Failed to fetch inventory");
      }

      const employeeRequests = await fetch(
        `${NOSH_DASHBOARDS_BASE_URL}/employee_request_parts?employeeMailId=${localStorage.getItem(
          "user"
        )}`,
        {
          method: "GET",
          headers: { "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3" },
        }
      );
      const employeeRequestsData = await employeeRequests.json();
      console.log("employee requests data", employeeRequestsData);
      if (employeeRequests.ok) {
        setRequests(employeeRequestsData);
      } else {
        console.error("Failed to fetch requests", employeeRequestsData);
      }
    } catch (err) {
      console.error("Fetch error", err);
      window.alert("Something went wrong while fetching data");
    }
  };

  // ✅ Run once on mount
  useEffect(() => {
    fetchInitialData();
  }, [reload]);

  // ✅ Handle form submit
  const handleSubmit = async (e) => {
    console.log("employee id", selectedEmployee);
    console.log("part id", selectedPart);
    console.log("quantity", quantity);
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const employeeDetails = employees.find(
      (emp) => emp.employeeMailId === localStorage.getItem("user")
    );

    console.log("employee Details", employeeDetails);

    if (!employeeDetails) {
      alert("You are not registered as employee in inventory Dashboard");
      return;
    }

    try {
      const today = new Date();
      const requestedDate =
        today.getDate().toString().padStart(2, "0") +
        "/" +
        (today.getMonth() + 1).toString().padStart(2, "0") +
        "/" +
        today.getFullYear();
      const res = await fetch(
        `${NOSH_DASHBOARDS_BASE_URL}/employee_request_parts`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            employeeMailId: localStorage.getItem("user"),
            requestId: uuidv4(),
            requestedPartId: selectedPart,
            version: version,
            quantityRequested: Number(quantity),
            reason: reason,
            partsToReturn: partsToReturn,
            requestedDate: requestedDate,
            status: "Pending",
          }),
        }
      );
      console.log({
        employeeMailId: localStorage.getItem("user"),
        requestId: uuidv4(),
        requestedPartId: selectedPart,
        version: version,
        quantityRequested: Number(quantity),
        reason: reason,
        partsToReturn: partsToReturn,
        requestedDate: requestedDate,
        status: "Pending",
      });
      if (res.ok) {
        setMessage("✅ Request submitted successfully!");
        setSelectedEmployee("");
        setSelectedPart("");
        setQuantity("");
        setReload((prev) => !prev);
      } else {
        setMessage("❌ Failed to submit request.");
      }
    } catch (err) {
      console.error(err);
      setMessage("❌ Failed to submit request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-container">
      <h2 className="dashboard-title">Employee Dashboard</h2>
      {/* ===== Form Section ===== */}
      <div className="form-card">
        <h2 className="form-title">Request Parts</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Parts Dropdown */}
          <div>
            <label className="form-label">Part</label>
            <select
              name="partId"
              value={selectedPart}
              onChange={(e) => setSelectedPart(e.target.value)}
              required
              className="form-select"
            >
              <option value="">-- Select Part --</option>
              {parts.map((part, i) => (
                <option key={i} value={part.productSalcompNumber}>
                  {part.productName}
                </option>
              ))}
            </select>
          </div>

          {/* Version Input */}
          <div>
            <label className="form-label">Version</label>
            <select
              name="version"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              required
              className="form-select"
            >
              <option value="">-- Select Version --</option>
              {parts
                .filter((part) => part.productSalcompNumber === selectedPart)
                .map((part, i) => (
                  <option key={i} value={part.version}>
                    {part.version}
                  </option>
                ))}
            </select>
          </div>

          {/* Quantity Input */}
          <div>
            <label className="form-label">Quantity</label>
            <input
              type="number"
              name="quantity"
              min="1"
              max={
                parts.find((part) => part.productSalcompNumber === selectedPart)
                  ?.cityDistribution?.bengaluru?.quantity ?? 0
              }
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="form-input"
              required
            />
          </div>
          <div>
            Max quantity available:{" "}
            {parts.find((part) => part.productSalcompNumber === selectedPart)
              ?.cityDistribution?.bengaluru?.quantity ?? 0}
          </div>

          {/* Reason Input */}
          <div>
            <label className="form-label">Reason</label>
            <input
              type="text"
              name="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="form-input"
              required
            />
          </div>

          {/* Parts To Return */}
          <div>
            <label className="form-label">Parts To Return</label>
            <input
              type="number"
              name="partsToReturn"
              min="0"
              max={quantity}
              value={partsToReturn}
              onChange={(e) => setPartsToReturn(e.target.value)}
              className="form-input"
              required
            />
          </div>

          {/* Submit Button */}
          <button type="submit" disabled={loading} className="form-button">
            {loading ? "Submitting..." : "Submit Request"}
          </button>
        </form>

        {/* Status Message */}
        {message && <p className="mt-4 text-center">{message}</p>}
      </div>

      {/* ===== Table Section ===== */}
      <div className="table-card">
        <h3 className="requests-title">My Requests</h3>

        <table className="requests-table">
          <thead>
            <tr>
              <th>Part</th>
              <th>Version</th>
              <th>Quantity Requested</th>
              <th>Reason</th>
              <th>Parts to Return</th>
              <th>Status</th>
              <th>Assigned Quantity</th>
              <th>Sender Notes</th>
              <th>Assigned Date</th>
              <th>Requested Date</th>
            </tr>
          </thead>
          <tbody>
            {requests.length > 0 ? (
              requests.map((req) => (
                <tr key={req.requestId}>
                  <td>{req.productName || req.requestedPartId}</td>
                  <td>{req.version}</td>
                  <td>{req.quantityRequested}</td>
                  <td>{req.reason}</td>
                  <td>{req.partsToReturn}</td>
                  <td>{req.status || "Pending"}</td>
                  <td>{req.quantityAssigned || ""}</td>
                  <td>{req.senderNotes || ""}</td>
                  <td>{req.assignedDate || ""}</td>
                  <td>{req.requestedDate || "N/A"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="10" style={{ textAlign: "center" }}>
                  No requests found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default EmployeeHome;
