import React, { useState, useEffect } from "react";
import "../styles/Inventory.css";
import { NOSH_DASHBOARDS_BASE_URL } from "../config/apiConfig";
import { v4 as uuidv4 } from "uuid";

const employeeTransactionAction = {
  issue: "ISSUE",
  return: "RETURN",
  destroy: "DESTROY",
  partialReturn: "PARTIAL_RETURN",
};

const Inventory = () => {
  const [inventory, setInventory] = useState();
  const [expandedRow, setExpandedRow] = useState(null);
  const [modal, setModal] = useState({ type: null, data: null });
  const [form, setForm] = useState({});
  const [filteredCity, setFilteredCity] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [table, setTable] = useState("inventory");
  const [transactions, setTransactions] = useState();
  const [selectedItem, setSelectedItem] = useState(null);
  const [cities, setCities] = useState([]);
  const [uploadError, setUploadError] = useState("");
  const [itemType, setItemType] = useState("accessories");
  const [expandedAccessory, setExpandedAccessory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeTransactions, setEmployeeTransactions] = useState(null);
  const [employeeHoldings, setEmployeeHoldings] = useState(null);
  const [employeeRequests, setEmployeeRequests] = useState(null);

  const loginType = localStorage.getItem("loginType");

  const handleDownloadTemplate = () => {
    const headers = [
      "accessorySalcompNumber",
      "productSalcompNumber",
      "productName",
      "pricePerProduct",
      "version",
      "quantity",
      "keptPlace",
      "dateIn",
      "expiry",
      "thresholdQuantity",
      "isSalcomp",
    ];

    const csvContent = headers.join(",") + "\n"; // headers only

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "csv_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const triggerMail = async (parts) => {
    const url =
      "https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev/inventory_threshold_mail";

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ parts }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log("Mail triggered successfully:", data);
      return data;
    } catch (error) {
      console.error("Error triggering mail:", error);
      throw error;
    }
  };

  const fetchEmployees = async () => {
    try {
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

      if (employeeResponse.ok) {
        setEmployees(employeesData);
      } else {
        console.error(employeesData);
        window.alert("Failed to fetch employees");
      }
    } catch (err) {
      console.error("Error fetching employees:", err);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const inventoryChange = async (data, method = "POST") => {
    try {
      const response = await fetch(
        `${NOSH_DASHBOARDS_BASE_URL}/inventory_upload_csv`,
        {
          method: method,
          headers: {
            "Content-Type": "application/json",
            "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
          },
          body: JSON.stringify(data),
        }
      );

      if (response.ok) {
        return await response.json();
      } else {
        console.error(
          "Inventory API Error:",
          response.status,
          response.statusText
        );
        return null;
      }
    } catch (error) {
      console.error("Inventory API Error:", error);
      return null;
    }
  };

  const employeeChange = async (data, method = "POST") => {
    try {
      const response = await fetch(
        `${NOSH_DASHBOARDS_BASE_URL}/inventory-employee`,
        {
          method: method,
          headers: {
            "Content-Type": "application/json",
            "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
          },
          body: JSON.stringify(data),
        }
      );

      const result = await response.json();

      if (response.ok) {
        return result;
      } else {
        console.error(
          "Inventory Employee API Error:",
          response.status,
          response.statusText
        );
        return result;
      }
    } catch (error) {
      console.error("Inventory API Error:", error);
      return { error: "Network error. Please try again." };
    }
  };

  const handleFileUpload = async (event) => {
    setUploadError("");
    const file = event.target.files[0];
    if (!file) {
      return;
    }

    const allowedTypes = [
      "application/vnd.ms-excel", // .xls
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
    ];

    if (!allowedTypes.includes(file.type)) {
      setUploadError("Please upload a valid Excel file (.xls or .xlsx)");
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        "https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev/inventory_upload_csv",
        {
          method: "POST",
          headers: {
            "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
            // Note: DO NOT set Content-Type header here; the browser sets it with the correct boundary
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        setUploadError("Upload failed: " + errorText);
        return;
      }

      const data = await response.json();
      alert("Upload successful!");
      console.log("Response data:", data);
      console.log("formdata", formData);
    } catch (e) {
      console.log("error formdata", e);
      alert("Upload failed due to network error.");
    } finally {
      setLoading(false);
    }
  };

  const transactionChange = async (data, method = "POST") => {
    try {
      const response = await fetch(
        `${NOSH_DASHBOARDS_BASE_URL}/inventory-transactions`,
        {
          method: method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      );

      if (response.ok) {
        return await response.json();
      } else {
        console.error(
          "Transaction API Error:",
          response.status,
          response.statusText
        );
        return null;
      }
    } catch (error) {
      console.error("Transaction API Error:", error);
      return null;
    }
  };

  const fetchInitialInventoryAndTransactions = async () => {
    const response = await fetch(
      `${NOSH_DASHBOARDS_BASE_URL}/inventory_upload_csv`,
      {
        method: "GET",
        headers: {
          "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
        },
      }
    );
    const data = await response.json();

    if (response.ok) {
      const citiesEntry = data.find(
        (x) => x.accessorySalcompNumber === "cities"
      );
      const cities = citiesEntry?.listOfCities || [];
      const inventoryData = data.filter(
        (x) => x.accessorySalcompNumber !== "cities"
      );
      console.log("citiess", cities);
      console.log("inventoryDataaaaa", data);

      setCities(cities);
      setInventory(inventoryData);
    } else {
      console.error(response);
      window.alert("Failed to fetch inventory");
    }

    const transactionsResponse = await fetch(
      `${NOSH_DASHBOARDS_BASE_URL}/inventory-transactions`
    );
    const transactionsData = await transactionsResponse.json();

    if (transactionsResponse.ok) {
      transactionsData.sort((a, b) => b.sentOn - a.sentOn);
      setTransactions(transactionsData);
    } else {
      console.error(transactionsResponse);
      window.alert("Failed to fetch transactions");
    }

    const employeeResponse = await fetch(
      `${NOSH_DASHBOARDS_BASE_URL}/inventory-employee`,
      {
        method: "GET",
        headers: {
          "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
        },
      }
    );
    console.log("employeeResponse", employeeResponse);
    const employeesData = await employeeResponse.json();
    if (employeeResponse.ok) {
      setEmployees(employeesData);
    } else {
      console.error(transactionsResponse);
      window.alert("Failed to fetch employees");
    }

    const employeeHoldingResponse = await fetch(
      `${NOSH_DASHBOARDS_BASE_URL}/employee-inventory-holding`,
      {
        method: "GET",
        headers: {
          "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
        },
      }
    );

    const employeeHoldingData = await employeeHoldingResponse.json();
    console.log("employeeHoldingResponseData", employeeHoldingData);
    if (employeeHoldingResponse.ok) {
      setEmployeeHoldings(employeeHoldingData);
    } else {
      console.error(employeeHoldingResponse);
      window.alert("failed to fetch employee holdings data");
    }

    const employeeTransactionResponse = await fetch(
      `${NOSH_DASHBOARDS_BASE_URL}/employee-transactions`,
      {
        method: "GET",
        headers: {
          "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
        },
      }
    );

    const employeeTransactionData = await employeeTransactionResponse.json();
    console.log("employeeTransactionResponseData", employeeTransactionData);
    if (employeeTransactionResponse.ok) {
      setEmployeeTransactions(employeeTransactionData);
    } else {
      console.error(employeeTransactionResponse);
      window.alert("Failed to fetch employee transactions");
    }

    const employeeRequestResponse = await fetch(
      `${NOSH_DASHBOARDS_BASE_URL}/employee_request_parts`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
    const employeeRequestData = await employeeRequestResponse.json();
    console.log("employee requests data", employeeRequestData);

    if (employeeRequestResponse.ok) {
      setEmployeeRequests(employeeRequestData);
    } else {
      console.error(employeeRequestResponse);
      window.alert("Failed to fetch employee requests");
    }
  };

  useEffect(() => {
    fetchInitialInventoryAndTransactions();
  }, []);

  const handleRowClick = (identifier, version = null) => {
    // For inventory items: identifier is salcompNumber, version is provided
    // For transactions: identifier is transactionId, version is null
    const key = version ? `${identifier}:::${version}` : identifier;
    setExpandedRow(expandedRow === key ? null : key);
  };

  const openAddModal = () => {
    setForm({
      productName: "",
      accessorySalcompNumber: "",
      version: "",
      pricePerProduct: "",
      itemType: "",
      productSalcompNumber: "",
    });
    setModal({ type: "add", data: null });
  };

  const openCheckinModal = () => {
    setForm({
      productSalcompNumber: "",
      version: "",
      dateIn: "",
      quantity: "",
      keptPlace: "",
      expiry: "",
      thresholdQuantity: "",
    });
    setModal({ type: "checkin", data: null });
  };

  const openCheckoutModal = (item) => {
    setForm({
      destinationCity: cities.find((city) => city !== "bengaluru"),
      quantity: "",
      senderNotes: "",
      assignToEmployee: false,
      employeeName: "",
      returnDate: "",
      partsReturn: "",
      employeeId: "",
      reason: "",
    });
    setModal({ type: "checkout", data: item });
  };

  const openEmployeeRequestsModal = (request) => {
    console.log("asignnnnnnnnnnnnnnnnnnn");
    setForm({
      employeeMailId: request.employeeMailId,
      assignedQuantity: "",
      senderNotes: "",
    });
    setModal({ type: "employeeRequests", data: request });
  };

  const openEditInventoryModal = () => {
    setForm({ salcompNumber: "", version: "", cityDistribution: {} });
    setSelectedItem(null);
    setModal({ type: "edit", data: null });
  };

  const openAddCityModal = () => {
    setForm({ city: "" });
    setModal({ type: "addCity", data: null });
  };

  const openAddEmployeeModal = () => {
    setForm({ employeeId: "", employeeName: "" });
    setModal({ type: "addEmployee", data: null });
  };

  const openEmployeeTicketsModal = () => {
    setForm({});
    setTable("employeeRequests");
  };

  const closeModal = () => {
    setModal({ type: null, data: null });
    setForm({});
  };

  const openReturnModal = (transaction) => {
    console.log("transactionnnn return modal", transaction);
    const item = inventory?.find((item) => {
      const txnSalcomp = transaction.productSalcompNumber;
      const txnSalcompNumber = txnSalcomp.includes("#")
        ? txnSalcomp.split("#")[1]
        : txnSalcomp;

      return (
        item.productSalcompNumber.split("#")[1] === txnSalcompNumber &&
        item.version === transaction.version
      );
    });

    console.log("itemssss return modal", item);

    setForm({
      status: transaction.status,
      receivedBy: transaction.receivedBy,
      receivedOn: transaction.receivedOn,
      receivedQuantity: transaction.receivedQuantity,
      receiverNotes: transaction.receiverNotes,
      productSalcompNumber: transaction.productSalcompNumber,
      version: transaction.version,
      from: transaction.from,
      employeeId: transaction.employeeId,
      quantitySent: transaction.quantitySent
    });
    setModal({ type: "employeeReturn", data: { ...transaction, item } });
  };

  const handleReturn = async (e) => {
    e.preventDefault();
    console.log("modal data of handle return", modal.data);
    console.log("form data", form);
    console.log("employee holdings", employeeHoldings);
    const currentItem = modal.data.item;
    console.log("item data ((((((((((((((((((((((", modal.data.item);
    const employeeQuantityHeld = employeeHoldings.find(
      (emp) => emp.employeeId === form.employeeId
    ).quantityHeld;
    const employeeQuantityDestroyed = employeeHoldings.find(
      (emp) => emp.employeeId === form.employeeId
    ).quantityDestroyed;
    console.log("quantityHeld", employeeQuantityHeld);
    console.log("current item of handle return", currentItem);
    if (!currentItem) {
      window.alert("Item data not found");
      return;
    }

    const employeeTransactionData = employeeTransactions.find(
      (emp) => emp.employeeId === modal.data.employeeId
    );
    const employeeQuantityAssignedData = employeeTransactionData.sentQuantity;
    let status;
    console.log("return typeeeeeeeeeee", form.returnType);
    if (form.returnType === employeeTransactionAction.partialReturn) {
      if (
        Number(form.receivedQuantity || 0) +
          Number(form.destroyedQuantity || 0) ===
        employeeQuantityAssignedData
      ) {
        status = employeeTransactionAction.return;
      } else {
        status = form.returnType;
      }
    } else {
      status = form.returnType;
    }

    const transactionData = {
      transactionId: modal.data.transactionId,
      employeeId: modal.data.employeeId,
      status,
      receivedBy: form.receivedBy,
      receivedOn: Math.floor(new Date(form.receivedOn).getTime() / 1000),
      receivedQuantity: Number(form.receivedQuantity),
      destroyedQuantity: Number(form.destroyedQuantity),
      receiverNotes: form.receiverNotes || "",
    };

    const inventoryUpdateData = {
      accessorySalcompNumber: currentItem.accessorySalcompNumber,
      productSalcompNumber: currentItem.productSalcompNumber,
      version: currentItem.version,
      assignedStock:
        Number(currentItem.assignedStock) === 0
          ? 0
          : Math.max(
              0,
              Number(currentItem.assignedStock || 0) -
                Number(form.receivedQuantity || 0)
            ),
      usedStock:
        Number(currentItem.usedStock) === 0
          ? 0
          : Math.max(
              0,
              Number(currentItem.usedStock || 0) +
                Number(form.receivedQuantity || 0)
            ),
      destroyedStock:
        Number(currentItem.destroyedStock || 0) +
        Number(form.destroyedQuantity),
      cityDistribution: {
        ...currentItem.cityDistribution,
        bengaluru: {
          quantity:
            (currentItem.cityDistribution?.bengaluru?.quantity || 0) +
            Number(form.receivedQuantity),
          keptPlace: currentItem.cityDistribution?.bengaluru.keptPlace || "",
        },
      },
    };

    const employeeHolding = {
      employeeId: form.employeeId,
      employeeName: modal.data.employeeName,
      productSalcompNumber: currentItem.productSalcompNumber,
      productName: modal.data.productName,
      quantityHeld:
        Number(employeeQuantityHeld || 0) -
        (Number(form.receivedQuantity || 0) +
          Number(form.destroyedQuantity || 0)),
      quantityDestroyed:
        Number(employeeQuantityDestroyed || 0) +
        Number(form.destroyedQuantity || 0),
      lastUpdated: Date.now(),
    };

    const payload = {
      transactionType: "return",
      transactionData,
      employeeHolding,
      inventoryUpdateData,
    };

    console.log("final payload", payload);

    try {
      const response = await fetch(
        `${NOSH_DASHBOARDS_BASE_URL}/inventory-dashboard-employees-transaction`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();
      console.log("Lambda response:", result);

      if (result.success) {
        window.alert("Return successful");
        fetchInitialInventoryAndTransactions();
        closeModal();
        return;
      } else {
        window.alert("Return failed: " + (result.message || "Unknown error"));
      }
      closeModal();
      return;
    } catch (error) {
      console.error("Error calling Lambda:", error);
      window.alert("Something went wrong during checkout");
      return;
    }
  };

  const openDeliveredModal = (transaction) => {
    console.log("transactionnnn", transaction);
    const item = inventory?.find((item) => {
      console.log("itemmmmm", item);
      return (
        item.productSalcompNumber.split("#")[1] === transaction.salcompNumber &&
        item.version === transaction.version
      );
    });

    setForm({
      status: "delivered",
      receivedBy: transaction.receivedBy,
      receivedOn: transaction.receivedOn,
      receivedQuantity: transaction.receivedQuantity,
      receiverNotes: transaction.receiverNotes,
      salcompNumber: transaction.salcompNumber,
      version: transaction.version,
      from: transaction.from,
    });
    setModal({ type: "delivered", data: { ...transaction, item } });
  };

  const handleDelivered = async (e) => {
    e.preventDefault();
    console.log("modal data", modal.data);
    const currentItem = modal.data.item;
    if (!currentItem) {
      window.alert("Item data not found");
      return;
    }

    const deliveredData = {
      transactionId: modal.data.transactionId,
      status: "delivered",
      receivedBy: form.receivedBy,
      receivedOn: Math.floor(new Date(form.receivedOn).getTime() / 1000),
      receivedQuantity: Number(form.receivedQuantity),
      receiverNotes: form.receiverNotes || "",
    };

    const result = await transactionChange(deliveredData, "PATCH");

    const inventoryUpdateData = {
      accessorySalcompNumber: currentItem.accessorySalcompNumber,
      productSalcompNumber: currentItem.productSalcompNumber,
      version: currentItem.version,
      quantity: currentItem.quantity + Number(form.receivedQuantity),
      cityDistribution: {
        ...currentItem.cityDistribution,
        [modal.data.to]: {
          quantity:
            (currentItem.cityDistribution[modal.data.to]?.quantity || 0) +
            Number(form.receivedQuantity),
          keptPlace:
            currentItem.cityDistribution[modal.data.to]?.keptPlace || "",
        },
      },
    };

    const inventoryResult = await inventoryChange(inventoryUpdateData, "PUT");

    if (result && inventoryResult) {
      window.alert("Status updated to delivered");
      fetchInitialInventoryAndTransactions();
    } else {
      window.alert("Failed to update status");
    }
    closeModal();
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    const newEmployeeData = {
      employeeId: form.employeeId,
      employeeName: form.employeeName,
      employeeMailId: form.employeeMailId,
    };

    try {
      const employeeResult = await employeeChange(newEmployeeData, "POST");
      console.log("employeeResult", employeeResult);

      if (employeeResult && !employeeResult.error) {
        window.alert("Employee Added");
        await fetchEmployees(); // 🔁 re-fetch updated list
      } else {
        window.alert(employeeResult.error || "Failed to add employee");
      }
    } catch (err) {
      console.error("Error adding employee:", err);
      window.alert("Something went wrong while adding employee");
    } finally {
      closeModal();
    }
  };

  const totalHeld =
    employeeHoldings?.find((h) => h.employeeId === form.employeeId)
      ?.quantityHeld || 0;

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    const numValue = Number(value);
    let newForm = { ...form, [name]: value };

    // ---------------- check partsReturn vs quantity ----------------
    if (name === "partsReturn") {
      const partsReturnValue = numValue; // freshly typed value
      const quantity = newForm.quantity || 0; // updated value if present

      if (partsReturnValue > quantity) {
        alert(`Parts to return cannot exceed assigned quantity (${quantity})`);
        return; // stop updating state
      }
    }

    if (name === "quantity") {
      const partsReturnValue = newForm.partsReturn || 0;
      const quantity = numValue;

      if (partsReturnValue > quantity) {
        alert(
          `Parts to return (${partsReturnValue}) cannot exceed quantity (${quantity})`
        );
        return; // stop updating state
      }
    }

    // -------------------- RETURN TYPE: return --------------------
    if (newForm.returnType === employeeTransactionAction.return) {
      newForm.receivedQuantity = totalHeld;
      newForm.destroyedQuantity = 0;
    }

    // -------------------- RETURN TYPE: partial-return --------------------
    if (newForm.returnType === employeeTransactionAction.partialReturn) {
      const received = parseInt(newForm.receivedQuantity || 0, 10);
      const destroyed = parseInt(newForm.destroyedQuantity || 0, 10);

      if (received + destroyed > totalHeld) {
        alert("Total (received + destroyed) cannot exceed " + totalHeld);
        return; // prevent updating
      }
    }

    // -------------------- RETURN TYPE: destroy --------------------
    if (newForm.returnType === employeeTransactionAction.destroy) {
      newForm.receivedQuantity = 0;
      if (name === "destroyedQuantity") {
        if (numValue > totalHeld) {
          alert("Cannot destroy more than total held!");
          return; // ✅ stop instead of forcing
        } else {
        }
      }
    }

    setForm(newForm);

    if (name === "itemType") {
      setForm((prev) => ({
        ...prev,
        itemType: value,
        productSalcompNumber: value === "part" ? prev.productSalcompNumber : "",
      }));
      return;
    }

    if (modal.type === "checkout" && name === "employeeName") {
      const employeeData = employees.find(
        (employee) => employee.employeeName === value
      );
      setForm((prev) => ({
        ...prev,
        employeeName: value,
        employeeId: employeeData.employeeId,
      }));
    }

    if (name === "addEmployeeName" && modal.type === "addEmployee") {
      console.log("employeeeeeeeeeeeeeeeee");
      setForm((prev) => ({
        ...prev,
        employeeName: value,
      }));
      return;
    }
    if (name === "addEmployeeId" && modal.type === "addEmployee") {
      console.log("employeeeeeeeeeeeeeeeee");
      setForm((prev) => ({
        ...prev,
        employeeId: value,
      }));
      return;
    }

    if (name === "addEmployeeMailId" && modal.type === "addEmployee") {
      console.log("employeeeeeeeeeeeeeeeee");
      setForm((prev) => ({
        ...prev,
        employeeMailId: value,
      }));
      return;
    }
    if (name === "quantity" && modal.type === "checkout") {
      const maxQuantity =
        modal.data?.cityDistribution["bengaluru"]?.quantity || 0;
      console.log("maxQuantityyyyyy", maxQuantity);
      const numValue = Number(value);
      console.log("numValueeee", numValue);
      setForm((prev) => ({
        ...prev,
        quantity: Math.min(numValue, maxQuantity), // clamp to max
      }));
      return;
    }

    if (name === "receivedQuantity") {
      const numValue = Number(value);

      // If return type is "partial-return", clamp by totalHeld
      if (form.returnType === employeeTransactionAction.partialReturn) {
        setForm((prev) => ({
          ...prev,
          receivedQuantity: Math.min(numValue, totalHeld),
        }));
        return;
      }

      // If return type is "return", it's auto-handled (readOnly, set to totalHeld)
      if (
        form.returnType === employeeTransactionAction.return ||
        form.returnType === employeeTransactionAction.destroy
      ) {
        return;
      }

      // Default case (like checkin) -> clamp to sentQuantity
      const maxQuantity = modal.data?.sentQuantity || 0;
      setForm((prev) => ({
        ...prev,
        receivedQuantity: Math.min(numValue, maxQuantity),
      }));
      return;
    }

    // Handle part selection in edit modal
    if (name === "productSalcompNumber" && modal.type === "edit") {
      console.log("valueeeeeeee", value);
      const [productSalcompNumber, version] = value.split(":::");
      const item = inventory?.find(
        (item) =>
          item.productSalcompNumber === productSalcompNumber &&
          item.version === version
      );
      setSelectedItem(item);
      setForm((prev) => ({
        ...prev,
        productSalcompNumber: productSalcompNumber,
        version: version,
        cityDistribution: item?.cityDistribution || {},
      }));
      return;
    }

    // Handle city quantity changes in edit modal
    if (modal.type === "edit" && cities.includes(name)) {
      setForm((prev) => ({
        ...prev,
        cityDistribution: {
          ...prev.cityDistribution,
          [name]: {
            quantity: Number(value) || 0,
            keptPlace:
              prev.cityDistribution[name]?.keptPlace ||
              selectedItem?.cityDistribution[name]?.keptPlace ||
              "",
          },
        },
      }));
      return;
    }

    // Handle part selection in checkin modal
    if (name === "productSalcompNumber" && modal.type === "checkin") {
      const [productSalcompNumber, version] = value.split(":::");
      setForm((prev) => ({
        ...prev,
        productSalcompNumber: productSalcompNumber,
        version: version,
      }));
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddPart = async (e) => {
    e.preventDefault();
    let newPart;
    console.log("prodddddddddddddd", form.productSalcompNumber);
    console.log("itemtypeeeeeee", form.itemType);

    if (form.itemType === "accessory") {
      const existingPart = inventory?.find((item) => {
        console.log("form.accessory", form.accessorySalcompNumber);
        return (
          item.accessorySalcompNumber === form.accessorySalcompNumber &&
          item.version === form.version
        );
      });
      console.log("exisitng part", existingPart);
      if (existingPart) {
        window.alert("Part already exists");
        return;
      }

      newPart = {
        accessorySalcompNumber: form.accessorySalcompNumber,
        productSalcompNumber: `INFO#${form.accessorySalcompNumber}`,
        version: form.version,
        productName: form.productName,
        pricePerProduct: Number(form.pricePerProduct),
        cityDistribution: cities.reduce((acc, city) => {
          acc[city] = { quantity: 0, keptPlace: "" };
          return acc;
        }, {}),
        totalStock: 0,
        assignedStock: 0,
        destroyedStock: 0,
      };
    }

    if (form.itemType === "part") {
      const existingAccessory = inventory?.find(
        (item) =>
          // item.accessorySalcompNumber === form.accessorySalcompNumber &&
          // item.version === form.version
          item.accessorySalcompNumber === form.accessorySalcompNumber
      );
      if (!existingAccessory) {
        window.alert(
          "Accessory corresponding to the entered part does not exist"
        );
        return;
      }
      const existingPart = inventory?.find((item) => {
        console.log("item", item);
        console.log("itemproductsalcompnumber", item.productSalcompNumber);
        console.log("formproductsalcompnumber", form.productSalcompNumber);
        return (
          item.productSalcompNumber?.split("#")[1] ===
            form.productSalcompNumber && item.version === form.version
        );
      });
      if (existingPart) {
        window.alert("Part already exists");
      }

      newPart = {
        accessorySalcompNumber: form.accessorySalcompNumber,
        productSalcompNumber: `PART#${form.productSalcompNumber}`,
        version: form.version,
        productName: form.productName,
        pricePerProduct: Number(form.pricePerProduct),
        cityDistribution: cities.reduce((acc, city) => {
          acc[city] = { quantity: 0, keptPlace: "" };
          return acc;
        }, {}),
        totalStock: 0,
        assignedStock: 0,
        destroyedStock: 0,
      };
    }

    console.log("newpart", newPart);
    console.log(typeof newPart.accessorySalcompNumber);
    console.log(typeof newPart.productSalcompNumber);

    const result = await inventoryChange(newPart, "POST");
    if (result) {
      window.alert("Part added successfully");
      fetchInitialInventoryAndTransactions();
    } else {
      window.alert("Failed to add part");
    }
    closeModal();
  };

  const handleCheckin = async (e) => {
    e.preventDefault();
    console.log("checkinsalcompnumber", form.productSalcompNumber);
    console.log("inventory", inventory);
    const currentItem = inventory?.find((item) => {
      console.log("itemcheckinproductsalcompnumber", item.productSalcompNumber);
      return (
        item.productSalcompNumber.split("#")[1] === form.productSalcompNumber &&
        item.version === form.version
      );
    });
    console.log("currentcheckinsalcompnumber", currentItem);

    if (currentItem.expiry === form.expiry) {
      window.alert("existing part with different expiry time found");
      closeModal();
      return;
    }
    const currentbengaluruQty =
      currentItem?.cityDistribution?.bengaluru?.quantity || 0;
    const newQuantity = Number(form.quantity);

    const checkinData = {
      accessorySalcompNumber: currentItem.accessorySalcompNumber,
      productSalcompNumber: currentItem.productSalcompNumber,
      version: form.version,
      dateIn: form.dateIn,
      totalStock: Number(currentItem.totalStock) + Number(form.quantity),
      expiry: form.expiry,
      thresholdQuantity: form.thresholdQuantity,
      cityDistribution: {
        ...currentItem?.cityDistribution,
        bengaluru: {
          quantity: currentbengaluruQty + newQuantity,
          keptPlace:
            form.keptPlace !== ""
              ? form.keptPlace
              : currentItem?.cityDistribution?.bengaluru?.keptPlace || "",
        },
      },
    };
    console.log("chekinfinalpayloaddata", checkinData);

    const result = await inventoryChange(checkinData, "PUT");
    if (result) {
      window.alert("Added to warehouse successfully");
      fetchInitialInventoryAndTransactions();
    } else {
      window.alert("Failed to add to warehouse");
    }
    closeModal();
  };

  // Edit Inventory
  const handleEditInventory = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;

    const tempItem = { cityDistribution: form.cityDistribution };
    const totalQuantity = getTotalQuantity(tempItem);

    const updateData = {
      salcompNumber: selectedItem.salcompNumber,
      version: selectedItem.version,
      quantity: totalQuantity,
      cityDistribution: form.cityDistribution,
    };

    const result = await inventoryChange(updateData, "PATCH");
    if (result) {
      window.alert("Inventory updated successfully");
      fetchInitialInventoryAndTransactions();
    } else {
      window.alert("Failed to update inventory");
    }
    closeModal();
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    console.log("coming");
    const currentItem = inventory?.find((item) => {
      return (
        item.productSalcompNumber === modal.data.productSalcompNumber &&
        item.version === modal.data.version
      );
    });

    const employeeData = employees.find((emp) => {
      return emp.employeeId === form.employeeId;
    });
    console.log("employee Data", employeeData);

    console.log("formData", form);
    console.log("modal data", modal.data);
    console.log("current item", currentItem);
    console.log("employees", employees);

    const checkoutQuantity = Number(form.quantity || 0);
    const currentbengaluruQty =
      currentItem?.cityDistribution?.bengaluru?.quantity || 0;
    let inventoryUpdateData,
      transactionData,
      employeeHolding,
      employeeRequestData;

    // ... (existing logic for employee vs city transaction)

    try {
      let success = false;

      let statusValue;

      if (!form.partsReturn) {
        statusValue = employeeTransactionAction.destroy;
      } else {
        statusValue = employeeTransactionAction.issue;
      }

      if (form.assignToEmployee) {
        transactionData = {
          transactionId: uuidv4(),
          employeeId: form.employeeId,
          employeeName: form.employeeName,
          productSalcompNumber: modal.data.productSalcompNumber.split("#")[1],
          productName: modal.data.productName,
          version: modal.data.version,
          reason: form.reason,
          status: statusValue,
          from: "bengaluru",
          sentQuantity: checkoutQuantity,
          senderNotes: form.senderNotes || "",
          sentOn: Math.floor(Date.now() / 1000),
          expectedReturnParts: form.partsReturn,
        };
        employeeHolding = {
          employeeId: form.employeeId,
          employeeName: form.employeeName,
          productSalcompNumber: currentItem.productSalcompNumber,
          productName: modal.data.productName,
          quantityHeld: checkoutQuantity,
          quantityDestroyed: 0,
          lastUpdated: Date.now(),
        };

        inventoryUpdateData = {
          accessorySalcompNumber: modal.data.accessorySalcompNumber,
          productSalcompNumber: modal.data.productSalcompNumber,
          version: modal.data.version,
          assignedStock: Number(checkoutQuantity),
          destroyedStock: 0,
          cityDistribution: {
            ...currentItem?.cityDistribution,
            bengaluru: {
              quantity: Math.max(currentbengaluruQty - checkoutQuantity, 0),
              keptPlace:
                currentItem?.cityDistribution?.bengaluru?.keptPlace || "",
            },
          },
        };

        employeeRequestData = {
          employeeMailId: employeeData?.employeeMailId,
          requestId: uuidv4(),
          assignedDate: Math.floor(Date.now() / 1000),
          lastUpdated: Date.now(),
          partsToReturn: form.partsReturn,
          quantityAssigned: checkoutQuantity,
          quantityRequested: checkoutQuantity,
          reason: form.reason,
          requestedDate: Math.floor(Date.now() / 1000),
          requestedPartId: modal.data.productSalcompNumber.split("#")[1],
          senderNotes: form.senderNotes || "",
          status: "Assigned",
          version: modal.data.version,
        };

        console.log("employee data", employeeRequestData);

        const payload = {
          transactionType: "assign",
          requestFromEmployeeDashboard: false,
          transactionData,
          employeeHolding,
          employeeRequestData,
          inventoryUpdateData,
        };

        console.log("payload", payload);
        //Employee assignment checkout
        const response = await fetch(
          `${NOSH_DASHBOARDS_BASE_URL}/inventory-dashboard-employees-transaction`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );
        const result = await response.json();
        success = result.success;
      } else {
        // City-to-city checkout
        transactionData = {
          transactionId: uuidv4(),
          salcompNumber: modal.data.productSalcompNumber.split("#")[1],
          itemName: modal.data.productName,
          version: modal.data.version,
          status: "in transit",
          from: "bengaluru",
          to: form.destinationCity,
          sentQuantity: checkoutQuantity,
          senderNotes: form.senderNotes || "",
          sentOn: Math.floor(Date.now() / 1000),
        };
        inventoryUpdateData = {
          accessorySalcompNumber: modal.data.accessorySalcompNumber,
          productSalcompNumber: modal.data.productSalcompNumber,
          version: modal.data.version,
          assignedStock:
            Number(currentItem.assignedStock ?? 0) + Number(checkoutQuantity),
          destroyedStock: Number(currentItem.destroyedStock ?? 0) + 0,
          cityDistribution: {
            ...currentItem?.cityDistribution,
            bengaluru: {
              quantity: Math.max(currentbengaluruQty - checkoutQuantity, 0),
              keptPlace:
                currentItem?.cityDistribution?.bengaluru?.keptPlace || "",
            },
          },
        };

        const transactionResult = await transactionChange(
          transactionData,
          "POST"
        );
        if (!transactionResult) throw new Error("Transaction failed");

        const inventoryResult = await inventoryChange(
          inventoryUpdateData,
          "PUT"
        );
        console.log("inventory result data", inventoryResult);
        success = inventoryResult;
      }

      if (success) {
        window.alert("Checkout successful");

        // 1. Refresh inventory after checkout
        await fetchInitialInventoryAndTransactions();

        console.log("came");

        // 2. Check thresholds and trigger email (NEW LOGIC)
        const latestThresholdMetRecipes = inventory.filter((part) => {
          if (part.accessorySalcompNumber === "cities") return false;
          return part.productSalcompNumber === modal.data.productSalcompNumber;
        });
        console.log("come");
        console.log("latest threshold met recipes", latestThresholdMetRecipes);
        console.log("mdal data request part id", modal.data);

        if (latestThresholdMetRecipes.length > 0) {
          latestThresholdMetRecipes.forEach((recipe) => {
            const thresholdQuantity = Number(recipe.thresholdQuantity);
            const totalStock = Number(recipe.totalStock);
            const assignedStock =
              Number(recipe.assignedStock) + Number(checkoutQuantity);
            const destroyedStock = Number(recipe.destroyedStock);

            const totalOutOfInventoryStock = assignedStock + destroyedStock;
            const remainingStock = totalStock - totalOutOfInventoryStock;
            const isThresholdLineMet =
              totalStock - totalOutOfInventoryStock <= thresholdQuantity;
            recipe.remainingStock = remainingStock;

            console.log("thresholdQuantity", thresholdQuantity);
            console.log("total stock", totalStock);
            console.log("assignedstock", assignedStock);
            console.log("destroyed stock", destroyedStock);
            console.log("total out of inventory", totalOutOfInventoryStock);
            console.log("is threshold met", isThresholdLineMet);

            if (isThresholdLineMet) {
              triggerMail(recipe);
            } else {
              console.log(
                `Threshold not met for ${recipe.productSalcompNumber}`
              );
            }
          });
        }
        closeModal();
      } else {
        window.alert("Checkout failed");
      }
    } catch (error) {
      console.error("Error during checkout:", error);
      window.alert("Something went wrong during checkout");
    }
  };

  const handleEmployeeRequestsCheckout = async (e) => {
    e.preventDefault();

    e.preventDefault();
    console.log("producttttttt", modal.data.requestedPartId);
    const currentItem = inventory?.find((item) => {
      return (
        item.productSalcompNumber === modal.data.requestedPartId &&
        item.version === modal.data.version
      );
    });
    console.log("employees", employees);
    console.log("currentItem", currentItem);
    const currentbengaluruQty =
      currentItem?.cityDistribution?.bengaluru?.quantity || 0;
    const checkoutQuantity = Number(form.assignedQuantity || 0);
    console.log("form", form);
    console.log("event", e);
    console.log("modal", modal.data);

    const { assignedQuantity, employeeMailId, enderNotes } = form;
    const employeeDetails = employees.find(
      (emp) => emp.employeeMailId === employeeMailId
    );
    console.log("employee detailsss", employeeDetails);
    const transactionData = {
      transactionId: uuidv4(),
      employeeId: employeeDetails.employeeId,
      employeeName: employeeDetails.employeeName,
      productSalcompNumber: modal.data.requestedPartId,
      productName: currentItem.productName,
      version: modal.data.version,
      reason: form.reason,
      status: "assigned",
      from: "bengaluru",
      sentQuantity: checkoutQuantity,
      senderNotes: form.senderNotes || "",
      sentOn: Math.floor(Date.now() / 1000),
      expectedReturnParts: modal.data.partsToReturn,
    };
    const employeeHolding = {
      employeeId: employeeDetails.employeeId,
      employeeName: employeeDetails.employeeName,
      productSalcompNumber: modal.data.requestedPartId,
      productName: currentItem.productName,
      quantityHeld: checkoutQuantity,
      quantityDestroyed: 0,
      lastUpdated: Date.now(),
    };

    const inventoryUpdateData = {
      accessorySalcompNumber: currentItem.accessorySalcompNumber,
      productSalcompNumber: currentItem.productSalcompNumber,
      version: currentItem.version,
      assignedStock:
        Number(currentItem.assignedStock || 0) + Number(checkoutQuantity),
      destroyedStock: 0,
      cityDistribution: {
        ...currentItem?.cityDistribution,
        bengaluru: {
          quantity: Math.max(currentbengaluruQty - checkoutQuantity, 0),
          keptPlace: currentItem?.cityDistribution?.bengaluru?.keptPlace || "",
        },
      },
    };

    const employeeRequestData = {
      requestId: modal.data.requestId,
      employeeMailId: employeeMailId,
      quantityAssigned: checkoutQuantity,
      assignedData: Math.floor(Date.now() / 1000),
      senderNotes: form.senderNotes || "",
      status: "Assigned",
      lastUpdated: Date.now(),
    };

    const payload = {
      transactionType: "assign",
      requestFromEmployeeDashboard: true,
      transactionData,
      employeeHolding,
      inventoryUpdateData,
      employeeRequestData,
    };

    console.log("payload", payload);
    //Employee assignment checkout
    const response = await fetch(
      `${NOSH_DASHBOARDS_BASE_URL}/inventory-dashboard-employees-transaction`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    const result = await response.json();
    console.log("result", result);
    if (response.ok) {
      window.alert("Checkout successful");
    }

    await fetchInitialInventoryAndTransactions();

    // 2. Check thresholds and trigger email (NEW LOGIC)
    const latestThresholdMetRecipes = inventory.filter((part) => {
      if (part.accessorySalcompNumber === "cities") return false;
      return part.productSalcompNumber === modal.data.requestedPartId;
    });

    if (latestThresholdMetRecipes.length > 0) {
      latestThresholdMetRecipes.forEach((recipe) => {
        const thresholdQuantity = Number(recipe.thresholdQuantity);
        const totalStock = Number(recipe.totalStock);
        const assignedStock =
          Number(recipe.assignedStock) + Number(checkoutQuantity);
        const destroyedStock = Number(recipe.destroyedStock);

        const totalOutOfInventoryStock = assignedStock + destroyedStock;
        const isThresholdLineMet =
          totalStock - totalOutOfInventoryStock <= thresholdQuantity;

        const remainingStock = totalStock - totalOutOfInventoryStock;
        recipe.remainingStock = remainingStock;

        console.log("thresholdQuantity", thresholdQuantity);
        console.log("total stock", totalStock);
        console.log("assignedstock", assignedStock);
        console.log("destroyed stock", destroyedStock);
        console.log("total out of inventory", totalOutOfInventoryStock);
        console.log("is threshold met", isThresholdLineMet);

        if (isThresholdLineMet) {
          triggerMail(recipe);
        } else {
          console.log(`Threshold not met for ${recipe.productSalcompNumber}`);
        }
      });
    }
    closeModal();
  };

  const handleAddCity = async (e) => {
    e.preventDefault();
    const updateData = {
      salcompNumber: "cities",
      version: "cities",
      listOfCities: [...cities, form.city.toLowerCase()],
    };
    const result = await inventoryChange(updateData, "PATCH");
    if (result) {
      window.alert("City added successfully");
      fetchInitialInventoryAndTransactions();
    } else {
      window.alert("Failed to add city");
    }
    closeModal();
  };

  // Helper: get filtered inventory (by city and search)
  const getFilteredInventory = () => {
    if (table === "transactions") {
      let filtered = transactions || [];
      if (filteredCity) {
        filtered = filtered.filter(
          (transaction) =>
            (transaction.to &&
              transaction.to.toLowerCase() === filteredCity.toLowerCase()) ||
            (transaction.from &&
              transaction.from.toLowerCase() === filteredCity.toLowerCase())
        );
      }

      if (searchTerm.trim()) {
        const term = searchTerm.trim().toLowerCase();
        filtered = filtered.filter(
          (transaction) =>
            (transaction.to && transaction.to.toLowerCase().includes(term)) ||
            (transaction.from &&
              transaction.from.toLowerCase().includes(term)) ||
            (transaction.salcompNumber &&
              transaction.salcompNumber.toLowerCase().includes(term))
        );
      }
      return filtered;
    } else if (table === "employee-transactions") {
      let filtered = employeeTransactions || [];

      if (searchTerm.trim()) {
        const term = searchTerm.trim().toLowerCase();
        filtered = filtered.filter(
          (transaction) =>
            (transaction.employeeId &&
              transaction.employeeId.toLowerCase().includes(term)) ||
            (transaction.employeeName &&
              transaction.employeeName.toLowerCase().includes(term)) ||
            (transaction.productSalcompNumber &&
              transaction.productSalcompNumber.toLowerCase().includes(term))
        );
      }
      return filtered;
    } else {
      let filtered = inventory || [];
      if (filteredCity) {
        filtered = filtered.filter((item) => {
          const cityData = item.cityDistribution?.[filteredCity.toLowerCase()];
          return cityData && (cityData.quantity > 0 || cityData.keptPlace);
        });
      }
      if (searchTerm.trim()) {
        const term = searchTerm.trim().toLowerCase();
        filtered = filtered.filter(
          (item) =>
            (item.productName &&
              item.productName.toLowerCase().includes(term)) ||
            (item.accessorySalcompNumber &&
              item.accessorySalcompNumber.toLowerCase().includes(term))
        );
      }
      return filtered;
    }
  };

  // Helper: get total quantity for an item
  const getTotalQuantity = (item) => {
    return Object.values(item?.cityDistribution || {}).reduce(
      (sum, city) => sum + (city.quantity || 0),
      0
    );
  };

  const handleDropdownChange = (e) => {
    setItemType(e.target.value);
    setTable(e.target.value); // show dropdown selection content
  };

  // const handleEmployeeClick = () => {
  //   console.log("employeee");
  //   setTable("employee");
  // };

  return (
    <div className="inventory-dashboard">
      <div className="city-cards-row">
        {table === "employee" ? (
          <div className="employee-holdings-text">
            Employee Current Holdings
          </div>
        ) : table === "employee-transactions" ? (
          <div className="employee-holdings-text">Employee Transactions</div>
        ) : table === "employeeRequests" ? (
          <div className="employee-holdings-text">
            Employee Requests for Parts
          </div>
        ) : (
          <select
            className="city-dropdown"
            value={filteredCity || ""}
            onChange={(e) =>
              setFilteredCity(e.target.value === "" ? null : e.target.value)
            }
          >
            <option value="">All Cities</option>
            {cities?.map((city) => (
              <option key={city} value={city}>
                {city.charAt(0).toUpperCase() + city.slice(1)}
              </option>
            ))}
          </select>
        )}
        <div className="add-part-btn-container">
          {loginType === "admin" && (
            <>
              <button className="add-part-btn" onClick={openAddModal}>
                Add Part
              </button>
              <button className="add-part-btn" onClick={openAddCityModal}>
                Add City
              </button>
              <button className="add-part-btn" onClick={openAddEmployeeModal}>
                Add Employee
              </button>
              <button
                className="add-part-btn"
                onClick={openEmployeeTicketsModal}
              >
                Employee Tickets
              </button>
            </>
          )}
          <button className="add-part-btn" onClick={openCheckinModal}>
            Add Inventory
          </button>
          {loginType === "admin" && (
            <button className="add-part-btn" onClick={openEditInventoryModal}>
              Edit Inventory
            </button>
          )}
        </div>
      </div>

      <div className="inventory-search-container">
        <input
          className="inventory-search-input"
          type="text"
          placeholder={
            table === "inventory"
              ? "Search by Name or Salcomp Number"
              : table === "employee"
              ? "Search by Employee Name or ID"
              : "Search by Salcomp Number or From/To City"
          }
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <div className="table-toggle-btn-container">
          <select value={itemType} onChange={handleDropdownChange}>
            {/* <option value="all">All accessories and parts</option> */}
            <option value="inventory">Assemblies</option>
            <option value="parts">Parts</option>
            <option value="employee">Employee</option>
            <option value="transactions">Transactions</option>
            <option value="employee-transactions">Employee Transactions</option>
          </select>

          <button
            className="refresh-btn"
            onClick={() => {
              fetchInitialInventoryAndTransactions();
              setSearchTerm("");
              setFilteredCity(null);
              setTable("all");
            }}
          >
            Reset ⭮
          </button>

          <div className="upload-btn-group">
            <label className="upload-btn">
              {loading ? "Uploading..." : "Upload CSV"}
              <input
                type="file"
                accept=".xls, .xlsx, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFileUpload}
                style={{ display: "none" }}
              />
            </label>

            <button className="upload-btn" onClick={handleDownloadTemplate}>
              {loading ? "Downloading..." : "CSV Format"}
            </button>
          </div>

          {uploadError && (
            <div style={{ color: "red", marginTop: "4px", fontSize: "14px" }}>
              {uploadError}
            </div>
          )}

          {loading && (
            <div style={{ marginTop: "8px", fontSize: "14px", color: "blue" }}>
              ⏳ Uploading, please wait...
            </div>
          )}
        </div>

        <div className="total-cost-container">
          {table === "transactions" && (
            <div>
              Total Transaction Value: &nbsp;
              <strong style={{ fontSize: "20px" }}>
                ₹
                {getFilteredInventory()?.reduce((sum, transaction) => {
                  const item = inventory?.find(
                    (invItem) =>
                      (invItem.productSalcompNumber ===
                        transaction.productSalcompNumber ||
                        invItem.accessorySalcompNumber ===
                          transaction.productSalcompNumber) &&
                      invItem.version === transaction.version
                  );

                  console.log("Transaction:", transaction);
                  console.log("Matched Item:", item);

                  return (
                    sum +
                    transaction.sentQuantity * (item?.pricePerProduct || 0)
                  );
                }, 0)}
              </strong>
            </div>
          )}

          {table === "employee-transactions" && (
            <div>
              Total Employee Transaction Value: &nbsp;
              <strong style={{ fontSize: "20px" }}>
                ₹
                {getFilteredInventory()?.reduce((sum, transaction) => {
                  const item = inventory?.find(
                    (invItem) =>
                      invItem.productSalcompNumber ===
                        transaction.productSalcompNumber &&
                      invItem.version === transaction.version
                  );

                  // Debug logs
                  console.log("Transaction:", transaction);
                  console.log("Matched Item:", item);

                  return (
                    sum +
                    transaction.sentQuantity * (item?.pricePerProduct || 0)
                  );
                }, 0)}
              </strong>
            </div>
          )}

          {(table === "inventory" || table === "parts" || table === "all") && (
            <div>
              Total Inventory Value: &nbsp;
              <strong style={{ fontSize: "20" }}>
                ₹
                {inventory
                  ?.reduce((sum, item) => {
                    // sum all city quantities for this item
                    const totalQuantity = Object.values(
                      item.cityDistribution || {}
                    ).reduce(
                      (qSum, city) => qSum + (Number(city.quantity) || 0),
                      0
                    );

                    return (
                      sum + (Number(item.pricePerProduct) || 0) * totalQuantity
                    );
                  }, 0)
                  .toFixed(3)}
              </strong>
            </div>
          )}
        </div>
      </div>

      {table === "all" && (
        <div className="inventory-table-container">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Salcomp Number</th>
                <th>Version</th>
                <th>Item Name</th>
                <th>Quantity</th>
                <th>Actions</th>
                <th>Additional Information</th>
              </tr>
            </thead>
            <tbody>
              {console.log(getFilteredInventory())}
              {getFilteredInventory()?.map((item) => (
                <React.Fragment
                  key={`${item.accessorySalcompNumber}:::${item.version}`}
                >
                  <tr
                    className={`inventory-row${
                      expandedRow ===
                      `${item.accessorySalcompNumber}:::${item.version}`
                        ? " expanded"
                        : ""
                    }`}
                    // onClick={() =>
                    //   handleRowClick(item.accessorySalcompNumber, item.version)
                    // }
                  >
                    <td>{item.accessorySalcompNumber}</td>
                    <td>{item.version}</td>
                    <td>{item.productName}</td>
                    <td>
                      {filteredCity
                        ? item.cityDistribution[filteredCity]?.quantity || 0
                        : Object.values(item.cityDistribution).reduce(
                            (sum, city) => sum + city.quantity,
                            0
                          )}
                    </td>
                    <td>
                      <button
                        className="checkout-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          openCheckoutModal(item);
                        }}
                      >
                        Checkout
                      </button>
                    </td>
                    <td>
                      <button
                        className="checkout-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          const rowKey = `${item.accessorySalcompNumber}:::${item.version}`;
                          setExpandedRow(
                            expandedRow === rowKey ? null : rowKey
                          );
                        }}
                      >
                        Additional Information
                      </button>
                    </td>
                  </tr>
                  {expandedRow ===
                    `${item.accessorySalcompNumber}:::${item.version}` && (
                    <tr className="city-breakdown-row">
                      <td colSpan={11}>
                        <div className="city-breakdown">
                          <table className="city-table">
                            <thead>
                              <tr>
                                <th>City</th>
                                <th>Quantity</th>
                                <th>Kept place</th>
                                <th>Expiry</th>
                              </tr>
                            </thead>
                            <tbody>
                              {Object.entries(item?.cityDistribution || {}).map(
                                ([city, data]) => (
                                  <tr key={city}>
                                    <td>
                                      {city.charAt(0).toUpperCase() +
                                        city.slice(1)}
                                    </td>
                                    <td>{data.quantity}</td>
                                    <td>{data.keptPlace || "-"}</td>
                                    <td>
                                      {item.expiry &&
                                      ((data.quantity && data.quantity !== 0) ||
                                        (data.keptPlace &&
                                          data.keptPlace.trim() !== ""))
                                        ? `${item.expiry}`
                                        : "-"}
                                    </td>
                                  </tr>
                                )
                              )}
                            </tbody>
                          </table>
                        </div>
                        {/* Extra info */}
                        <div className="extra-info">
                          <h4>Additional Information: </h4>
                          <p>
                            <strong>Price per product: </strong>{" "}
                            {item.pricePerProduct || "N/A"}
                          </p>

                          <p>
                            <strong>Total value in house: </strong>
                            {item.pricePerProduct *
                              Object.values(item.cityDistribution).reduce(
                                (sum, city) => sum + city.quantity,
                                0
                              )}
                          </p>

                          {item.image && (
                            <div className="item-image">
                              <img src={item.image} alt={item.productName} />
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {table === "employee" && (
        <div className="inventory-table-container">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Employee Id</th>
                <th>Employee Mail Id</th>
                <th>Employee Name</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {employees
                .filter(
                  (emp) =>
                    emp.employeeId
                      .toLowerCase()
                      .includes(searchTerm.toLowerCase()) ||
                    emp.employeeName
                      .toLowerCase()
                      .includes(searchTerm.toLowerCase())
                )
                .map((emp, index) => {
                  // collect all inventory rows + their employeeDistribution entries for this employee
                  const distributions =
                    employeeHoldings.filter(
                      (eh) => eh.employeeId === emp.employeeId
                    ) || [];

                  const isOccupied = distributions.length > 0;

                  return (
                    <React.Fragment key={index}>
                      <tr
                        onClick={() => {
                          if (isOccupied) {
                            const newSelection =
                              selectedEmployee?.employeeId === emp.employeeId
                                ? null
                                : { ...emp, distributions };

                            console.log("Clicked employee:", emp);
                            console.log("Distributions found:", distributions);
                            console.log(
                              "Setting selectedEmployee to:",
                              newSelection
                            );

                            setSelectedEmployee(newSelection);
                          }
                        }}
                        style={{ cursor: isOccupied ? "pointer" : "default" }}
                      >
                        <td>{emp.employeeId}</td>
                        <td>{emp.employeeMailId || ""}</td>
                        <td>{emp.employeeName}</td>
                        <td>{isOccupied ? "Occupied" : "Not Occupied"}</td>
                      </tr>

                      {/* show details when selected */}
                      {selectedEmployee?.employeeId === emp.employeeId && (
                        <tr>
                          <td colSpan={3}>
                            <div className="details-box">
                              <strong>Occupied Details:</strong>
                              <table className="inner-table">
                                <thead>
                                  <tr>
                                    <th>Salcomp Number</th>
                                    <th>Quantity Held</th>
                                    <th>Quantity Destroyed</th>
                                    <th>Last Updated</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {selectedEmployee.distributions.map(
                                    (d, i) => (
                                      <tr key={i}>
                                        <td>{d.productSalcompNumber}</td>
                                        <td>{d.quantityHeld}</td>
                                        <td>{d.quantityDestroyed}</td>
                                        <td>{d.lastUpdated}</td>
                                      </tr>
                                    )
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {table === "employeeRequests" && (
        <div className="inventory-table-container">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Employee Mail Id</th>
                <th>Requested Part</th>
                <th>Quantity Requested</th>
                <th>Reason</th>
                <th>Parts to Return</th>
                <th>Status</th>
                <th>Requested Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employeeRequests && employeeRequests.length > 0 ? (
                employeeRequests
                  .sort(
                    (a, b) =>
                      new Date(b.requestedDate) - new Date(a.requestedDate)
                  )
                  .map((req, index) => (
                    <tr key={index}>
                      <td>{req.employeeMailId}</td>
                      <td>{req.requestedPartId}</td>
                      <td>{req.quantityRequested}</td>
                      <td>{req.reason}</td>
                      <td>{req.partsToReturn}</td>
                      <td>{req.status}</td>
                      <td>{req.requestedDate}</td>
                      <td>
                        <button
                          className="checkout-btn"
                          disabled={req.status === "Assigned"}
                          onClick={(e) => {
                            e.stopPropagation();
                            openEmployeeRequestsModal(req);
                          }}
                        >
                          {req.status === "Assigned" ? "Handed Over" : "Assign"}
                        </button>
                      </td>
                    </tr>
                  ))
              ) : (
                <tr>
                  <td colSpan="6" style={{ textAlign: "center" }}>
                    No requests found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {table === "inventory" && (
        <div className="inventory-table-container">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Salcomp Number</th>
                <th>Version</th>
                <th>Item Name</th>
                <th>Quantity</th>
                <th>Actions</th>
                <th>Additional Information</th>
              </tr>
            </thead>
            <tbody>
              {console.log("filtered inventory", getFilteredInventory())}
              {getFilteredInventory()
                ?.filter((item) =>
                  item.productSalcompNumber?.startsWith("INFO")
                )
                .map((item) => {
                  const rowKey = `${item.accessorySalcompNumber}:::${item.version}`;
                  return (
                    <React.Fragment key={rowKey}>
                      <tr
                        className={`inventory-row${
                          expandedAccessory === rowKey ? " expanded" : ""
                        }`}
                        onClick={() =>
                          setExpandedAccessory(
                            expandedAccessory === rowKey ? null : rowKey
                          )
                        }
                      >
                        <td>{item.accessorySalcompNumber}</td>
                        <td>{item.version}</td>
                        <td>{item.productName}</td>
                        <td>
                          {filteredCity
                            ? item.cityDistribution[filteredCity]?.quantity || 0
                            : Object.values(item.cityDistribution).reduce(
                                (sum, city) => sum + city.quantity,
                                0
                              )}
                        </td>
                        <td>
                          <button
                            className="checkout-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              openCheckoutModal(item);
                            }}
                          >
                            Checkout
                          </button>
                        </td>
                        <td>
                          <button
                            className="checkout-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              const infoKey = `${item.accessorySalcompNumber}:::${item.version}`;
                              setExpandedRow(
                                expandedRow === rowKey ? null : infoKey
                              );
                            }}
                          >
                            Additional Information
                          </button>
                        </td>
                      </tr>
                      {/* Show parts if accessory row expanded */}
                      {expandedAccessory === rowKey && (
                        <tr className="parts-row">
                          <td
                            colSpan={6}
                            style={{ background: "#f9f9f9", padding: "15px" }}
                          >
                            <div
                              className="parts-list"
                              style={{
                                border: "1px solid #ddd",
                                borderRadius: "8px",
                                background: "#fff",
                                padding: "10px",
                              }}
                            >
                              <h4
                                style={{ marginBottom: "10px", color: "#333" }}
                              >
                                Parts for {item.productName}
                              </h4>
                              <table
                                className="parts-table"
                                style={{
                                  width: "100%",
                                  borderCollapse: "collapse",
                                }}
                              >
                                <thead style={{ background: "#eef3ff" }}>
                                  <tr>
                                    <th
                                      style={{
                                        padding: "8px",
                                        borderBottom: "1px solid #ccc",
                                      }}
                                    >
                                      Part Number
                                    </th>
                                    <th
                                      style={{
                                        padding: "8px",
                                        borderBottom: "1px solid #ccc",
                                      }}
                                    >
                                      Version
                                    </th>
                                    <th
                                      style={{
                                        padding: "8px",
                                        borderBottom: "1px solid #ccc",
                                      }}
                                    >
                                      Name
                                    </th>
                                    <th
                                      style={{
                                        padding: "8px",
                                        borderBottom: "1px solid #ccc",
                                      }}
                                    >
                                      Quantity
                                    </th>
                                    <th
                                      style={{
                                        padding: "8px",
                                        borderBottom: "1px solid #ccc",
                                      }}
                                    >
                                      Checkout
                                    </th>
                                    <th
                                      style={{
                                        padding: "8px",
                                        borderBottom: "1px solid #ccc",
                                      }}
                                    >
                                      Additional Information
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(() => {
                                    const filteredParts =
                                      getFilteredInventory().filter((part) => {
                                        return (
                                          part.productSalcompNumber?.startsWith(
                                            "PART"
                                          ) &&
                                          part.accessorySalcompNumber ===
                                            item.accessorySalcompNumber
                                        );
                                      });

                                    if (filteredParts.length === 0) {
                                      return (
                                        <tr>
                                          <td
                                            colSpan={4}
                                            tyle={{
                                              textAlign: "center",
                                              padding: "10px",
                                            }}
                                          >
                                            No part for this accessory
                                          </td>
                                        </tr>
                                      );
                                    }

                                    return filteredParts.map((part) => {
                                      console.log("Rendering part:", part);

                                      return (
                                        <tr
                                          key={`${part.productSalcompNumber.replace(
                                            /^PART#/,
                                            ""
                                          )}:::${part.version}`}
                                        >
                                          <td
                                            style={{
                                              padding: "8px",
                                              borderBottom: "1px solid #eee",
                                            }}
                                          >
                                            {part.productSalcompNumber.replace(
                                              /^PART#/,
                                              ""
                                            )}
                                          </td>
                                          <td
                                            style={{
                                              padding: "8px",
                                              borderBottom: "1px solid #eee",
                                            }}
                                          >
                                            {part.version}
                                          </td>
                                          <td
                                            style={{
                                              padding: "8px",
                                              borderBottom: "1px solid #eee",
                                            }}
                                          >
                                            {part.productName}
                                          </td>
                                          <td
                                            style={{
                                              padding: "8px",
                                              // borderBottom: "1px solid #eee",
                                            }}
                                          >
                                            {
                                              <td>
                                                {filteredCity
                                                  ? part.cityDistribution[
                                                      filteredCity
                                                    ]?.quantity || 0
                                                  : Object.values(
                                                      part.cityDistribution
                                                    ).reduce(
                                                      (sum, city) =>
                                                        sum + city.quantity,
                                                      0
                                                    )}
                                              </td>
                                            }
                                          </td>
                                          <td
                                            style={{
                                              padding: "8px",
                                              borderBottom: "1px solid #eee",
                                            }}
                                          >
                                            <button
                                              className="checkout-btn"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                openCheckoutModal(part);
                                              }}
                                            >
                                              Checkout
                                            </button>
                                          </td>
                                          <td>
                                            <button
                                              className="checkout-btn"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                const rowKey = `${part.productSalcompNumber.replace(
                                                  /^PART#/,
                                                  ""
                                                )}:::${part.version}`;
                                                setExpandedRow(
                                                  expandedRow === rowKey
                                                    ? null
                                                    : rowKey
                                                );
                                              }}
                                            >
                                              Additional Information
                                            </button>
                                          </td>
                                        </tr>
                                      );
                                    });
                                  })()}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                      {expandedRow === rowKey && (
                        <tr className="city-breakdown-row">
                          <td colSpan={11}>
                            <div className="city-breakdown">
                              <table className="city-table">
                                <thead>
                                  <tr>
                                    <th>City</th>
                                    <th>Quantity</th>
                                    <th>Kept place</th>
                                    <th>Expiry</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {Object.entries(
                                    item?.cityDistribution || {}
                                  ).map(([city, data]) => (
                                    <tr key={city}>
                                      <td>
                                        {city.charAt(0).toUpperCase() +
                                          city.slice(1)}
                                      </td>
                                      <td>{data.quantity}</td>
                                      <td>{data.keptPlace || "-"}</td>
                                      <td>
                                        {item.expiry &&
                                        ((data.quantity &&
                                          data.quantity !== 0) ||
                                          (data.keptPlace &&
                                            data.keptPlace.trim() !== ""))
                                          ? `${item.expiry}`
                                          : "-"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>

                            {/* Extra info */}
                            <div className="extra-info">
                              <h4>Additional Information: </h4>
                              <p>
                                <strong>Price per piece:</strong>{" "}
                                {item.pricePerProduct || "N/A"}
                              </p>
                              <p>
                                <strong>Total value in house: </strong>{" "}
                                {item.pricePerProduct *
                                  Object.values(item.cityDistribution).reduce(
                                    (sum, city) => sum + city.quantity,
                                    0
                                  )}
                              </p>
                              {item.image && (
                                <div className="item-image">
                                  <img
                                    src={item.image}
                                    alt={item.productName}
                                  />
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}

      {table === "parts" && (
        <div className="inventory-table-container">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Salcomp Number</th>
                <th>Version</th>
                <th>Item Name</th>
                <th>Quantity</th>
                <th>Actions</th>
                <th>Additional Information</th>
              </tr>
            </thead>
            <tbody>
              {console.log(getFilteredInventory())}
              {getFilteredInventory()
                ?.filter((item) =>
                  item.productSalcompNumber?.startsWith("PART")
                )
                .map((item) => (
                  <React.Fragment
                    key={`${item.productSalcompNumber.replace(
                      /^PART#/,
                      ""
                    )}:::${item.version}`}
                  >
                    <tr
                      className={`inventory-row${
                        expandedRow ===
                        `${item.productSalcompNumber.replace(/^PART#/, "")}:::${
                          item.version
                        }`
                          ? " expanded"
                          : ""
                      }`}
                      // onClick={() =>
                      //   handleRowClick(
                      //     item.productSalcompNumber.replace(/^PART#/, ""),
                      //     item.version
                      //   )
                      // }
                    >
                      <td>{item.productSalcompNumber.replace(/^PART#/, "")}</td>
                      <td>{item.version}</td>
                      <td>{item.productName}</td>
                      <td>
                        {filteredCity
                          ? item.cityDistribution[filteredCity]?.quantity || 0
                          : Object.values(item.cityDistribution).reduce(
                              (sum, city) => sum + city.quantity,
                              0
                            )}
                      </td>
                      <td>
                        <button
                          className="checkout-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCheckoutModal(item);
                          }}
                        >
                          Checkout
                        </button>
                      </td>
                      <td>
                        <button
                          className="checkout-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            const rowKey = `${item.productSalcompNumber.replace(
                              /^PART#/,
                              ""
                            )}:::${item.version}`;
                            setExpandedRow(
                              expandedRow === rowKey ? null : rowKey
                            );
                          }}
                        >
                          Additional Information
                        </button>
                      </td>
                    </tr>
                    {expandedRow ===
                      `${item.productSalcompNumber.replace(/^PART#/, "")}:::${
                        item.version
                      }` && (
                      <tr className="city-breakdown-row">
                        <td colSpan={11}>
                          <div className="city-breakdown">
                            <table className="city-table">
                              <thead>
                                <tr>
                                  <th>City</th>
                                  <th>Quantity</th>
                                  <th>Kept place</th>
                                  <th>Expiry</th>
                                </tr>
                              </thead>
                              <tbody>
                                {Object.entries(
                                  item?.cityDistribution || {}
                                ).map(([city, data]) => (
                                  <tr key={city}>
                                    <td>
                                      {city.charAt(0).toUpperCase() +
                                        city.slice(1)}
                                    </td>
                                    <td>{data.quantity}</td>
                                    <td>{data.keptPlace || "-"}</td>
                                    <td>
                                      {item.expiry &&
                                      ((data.quantity && data.quantity !== 0) ||
                                        (data.keptPlace &&
                                          data.keptPlace.trim() !== ""))
                                        ? `${item.expiry}`
                                        : "-"}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Extra info */}
                          <div className="extra-info">
                            <h4>Additional Information: </h4>
                            <p>
                              <strong>Price per piece:</strong>{" "}
                              {item.pricePerProduct || "N/A"}
                            </p>
                            <p>
                              <strong>Total value in house: </strong>{" "}
                              {item.pricePerProduct *
                                Object.values(item.cityDistribution).reduce(
                                  (sum, city) => sum + city.quantity,
                                  0
                                )}
                            </p>
                            {item.image && (
                              <div className="item-image">
                                <img src={item.image} alt={item.productName} />
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {table === "transactions" && (
        <div className="inventory-table-container">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Salcomp Number</th>
                <th>Version</th>
                <th>Item Name</th>
                <th>Sent On</th>
                <th>Sent Quantity</th>
                {/* <th>From</th> */}
                <th>To</th>
                <th>Status</th>
                <th>Received On</th>
                <th>Received Quantity</th>
                <th>Discrepancy</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {getFilteredInventory()?.map((transaction) => (
                <React.Fragment key={transaction.transactionId}>
                  <tr
                    className={`inventory-row ${
                      expandedRow === transaction.transactionId
                        ? "expanded"
                        : ""
                    } 
                                            ${
                                              transaction.status ===
                                              "in transit"
                                                ? "in-transit"
                                                : ""
                                            }
                                            ${
                                              transaction.status === "delivered"
                                                ? "delivered"
                                                : ""
                                            }
                                        `}
                    onClick={() => handleRowClick(transaction.transactionId)}
                  >
                    <td>{transaction.salcompNumber}</td>
                    <td>{transaction.version}</td>
                    <td>
                      {transaction.itemName ||
                        inventory?.find(
                          (item) =>
                            item.salcompNumber === transaction.salcompNumber &&
                            item.version === transaction.version
                        )?.itemName}
                    </td>
                    <td>
                      {new Date(transaction.sentOn * 1000).toLocaleDateString(
                        "en-GB"
                      )}
                    </td>
                    <td>{transaction.sentQuantity}</td>
                    {/* <td>{transaction.from}</td> */}
                    <td>
                      {transaction?.to?.charAt(0).toUpperCase() +
                        transaction?.to?.slice(1)}
                    </td>
                    <td>
                      {transaction?.status?.charAt(0).toUpperCase() +
                        transaction?.status?.slice(1)}
                    </td>
                    <td>
                      {transaction?.receivedOn
                        ? new Date(
                            transaction.receivedOn * 1000
                          ).toLocaleDateString("en-GB")
                        : "-"}
                    </td>
                    <td>{transaction?.receivedQuantity || "-"}</td>
                    <td>
                      {transaction?.receivedQuantity !== undefined
                        ? transaction?.sentQuantity -
                            transaction?.receivedQuantity >
                          0
                          ? `${
                              transaction?.sentQuantity -
                              transaction?.receivedQuantity
                            } Missing`
                          : `${Math.abs(
                              transaction?.sentQuantity -
                                transaction?.receivedQuantity
                            )} Extra`
                        : "-"}
                    </td>
                    <td>
                      <button
                        className="checkout-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDeliveredModal(transaction);
                        }}
                        disabled={transaction.status === "delivered"}
                      >
                        Mark Delivered
                      </button>
                    </td>
                  </tr>
                  {expandedRow === transaction.transactionId && (
                    <tr className="city-breakdown-row">
                      <td colSpan={11}>
                        <div className="city-breakdown">
                          <table className="city-table">
                            <thead>
                              <tr>
                                <th>Sender Notes</th>
                                <th>Received By</th>
                                <th>Receiver Notes</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td>{transaction?.senderNotes || "-"}</td>
                                <td>{transaction?.receivedBy}</td>
                                <td>{transaction?.receiverNotes || "-"}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {table === "employee-transactions" && (
        <div className="inventory-table-container">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Product Salcomp Number</th>
                <th>Version</th>
                <th>Product Name</th>
                <th>Sent Quantity</th>
                <th>Employee Name</th>
                <th>Employee Id</th>
                <th>Reason</th>
                <th>Transaction Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {getFilteredInventory()?.map((transaction) => (
                <React.Fragment key={transaction.transactionId}>
                  <tr
                    className={`inventory-row ${
                      expandedRow === transaction.transactionId
                        ? "expanded"
                        : ""
                    } 
                                            ${
                                              transaction.status ===
                                              "in transit"
                                                ? "ISSUE"
                                                : ""
                                            }
                                            ${
                                              transaction.status === "delivered"
                                                ? "DESTROY"
                                                : ""
                                            },
                                            ${
                                              transaction.status === "delivered"
                                                ? "RETURN"
                                                : ""
                                            },
                                            ${
                                              transaction.status === "delivered"
                                                ? "PARTIAL_RETURN"
                                                : ""
                                            }
                                        `}
                    onClick={() => handleRowClick(transaction.transactionId)}
                  >
                    <td>{transaction.productSalcompNumber}</td>
                    <td>{transaction.version}</td>
                    <td>{transaction.productName}</td>
                    <td>{transaction.sentQuantity}</td>
                    <td>{transaction.employeeName}</td>
                    <td>{transaction.employeeId}</td>
                    <td>{transaction.reason}</td>
                    <td>{transaction.status}</td>
                    <td>
                      <button
                        className="checkout-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          openReturnModal(transaction);
                        }}
                        disabled={
                          transaction.status ===
                            employeeTransactionAction.return ||
                          transaction.status ===
                            employeeTransactionAction.destroy
                        }
                      >
                        {transaction.status ===
                          employeeTransactionAction.return ||
                        transaction.status === employeeTransactionAction.destroy
                          ? "Handed Over"
                          : "return"}
                      </button>
                    </td>
                  </tr>
                  {expandedRow === transaction.transactionId && (
                    <tr className="city-breakdown-row">
                      <td colSpan={11}>
                        <div className="city-breakdown">
                          <table className="city-table">
                            <thead>
                              <tr>
                                <th>Sender Notes</th>
                                <th>Reason of issue</th>
                                <th>Received By</th>
                                <th>Received On</th>
                                <th>Received Quantity</th>
                                <th>Destroyed Quantity</th>
                                <th>Receiver Notes</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td>{transaction?.senderNotes || "-"}</td>
                                <td>{transaction?.reason}</td>
                                <td>{transaction?.receivedBy || "-"}</td>
                                <td>{transaction?.receivedOn || "-"}</td>
                                <td>{transaction?.receivedQuantity}</td>
                                <td>{transaction?.destroyedQuantity || "-"}</td>
                                <td>{transaction?.receiverNotes || "-"}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add New Part Modal */}
      {modal.type === "add" && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 style={{ marginBottom: 20 }}>Add New Part</h2>
            <form className="add-part-form" onSubmit={handleAddPart}>
              <div className="form-row">
                <label>Accessory Salcomp Number</label>
                {form.itemType === "part" ? (
                  <select
                    name="accessorySalcompNumber"
                    value={form.accessorySalcompNumber || ""}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="" disabled>
                      Select Accessory
                    </option>
                    {console.log("inventory", inventory)}
                    {[
                      ...new Set(
                        inventory?.map((acc) => acc.accessorySalcompNumber)
                      ),
                    ].map((uniqueSalcomp) => (
                      <option key={uniqueSalcomp} value={uniqueSalcomp}>
                        {uniqueSalcomp}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    name="accessorySalcompNumber"
                    value={form.accessorySalcompNumber || ""}
                    onChange={handleFormChange}
                    required
                  />
                )}
              </div>
              <div className="form-row">
                <label>Version</label>
                <input
                  name="version"
                  value={form.version || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row">
                <label>Item Name</label>
                <input
                  name="productName"
                  value={form.productName || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row">
                <label>Price per piece</label>
                <input
                  name="pricePerProduct"
                  type="number"
                  value={form.pricePerProduct || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              {/* radio button section */}
              <div className="form-row">
                <label>
                  <input
                    type="radio"
                    name="itemType"
                    value="part"
                    checked={form.itemType === "part"}
                    onChange={handleFormChange}
                    required
                  />
                  Part
                </label>
                <label>
                  <input
                    type="radio"
                    name="itemType"
                    value="accessory"
                    checked={form.itemType === "accessory"}
                    onChange={handleFormChange}
                  />
                  Accessory
                </label>
              </div>
              {form.itemType === "part" && (
                <div className="form-row">
                  <label>Product Salcomp Number</label>
                  <input
                    name="productSalcompNumber"
                    value={form.productSalcompNumber || ""}
                    onChange={handleFormChange}
                    required
                  />
                </div>
              )}
              <div className="form-row-wrap">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-submit-btn">
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add to BLR Modal */}
      {modal.type === "checkin" && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Add Inventory to BLR Warehouse</h2>
            <form className="add-part-form" onSubmit={handleCheckin}>
              <div className="form-row">
                <label>Part</label>
                <select
                  name="productSalcompNumber"
                  value={
                    form.productSalcompNumber && form.version
                      ? `${form.productSalcompNumber}:::${form.version}`
                      : ""
                  }
                  onChange={handleFormChange}
                  required
                >
                  <option value="" disabled>
                    Select part
                  </option>
                  {inventory?.map((item) => {
                    console.log(
                      "formnnnnnnnnnnnnn",
                      form.productSalcompNumber && form.version
                        ? `${form.productSalcompNumber}:::${form.version}`
                        : ""
                    );
                    console.log(
                      "itemnnnnnnnnnnnnnnnnnnnn",
                      `${item.productSalcompNumber.split("#")[1]}:::${
                        item.version
                      }`
                    );
                    return (
                      <option
                        key={`${item.productSalcompNumber.split("#")[1]}:::${
                          item.version
                        }`}
                        value={`${item.productSalcompNumber.split("#")[1]}:::${
                          item.version
                        }`}
                      >
                        {item.productSalcompNumber.split("#")[1]} -{" "}
                        {item.version} {item.productName}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="form-row">
                <label>Date In</label>
                <input
                  name="dateIn"
                  type="date"
                  value={form.dateIn || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row">
                <label>Quantity</label>
                <input
                  name="quantity"
                  type="number"
                  value={form.quantity || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row">
                <label>Threshold Quantity</label>
                <input
                  name="thresholdQuantity"
                  type="number"
                  value={form.thresholdQuantity || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row">
                <label>Kept place</label>
                <input
                  name="keptPlace"
                  value={form.keptPlace || ""}
                  onChange={handleFormChange}
                  placeholder="Shelf 1, Shelf 2, etc."
                />
              </div>
              <div className="form-row">
                <label>Expiry</label>
                <input
                  name="expiry"
                  type="date"
                  value={form.expiry || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row-wrap">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-submit-btn">
                  Add to Warehouse
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Inventory Modal */}
      {modal.type === "edit" && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Edit Inventory</h2>
            <form className="add-part-form" onSubmit={handleEditInventory}>
              <div className="form-row">
                <label>Select Part</label>
                <select
                  name="productSalcompNumber"
                  value={
                    form.productSalcompNumber && form.version
                      ? `${form.productSalcompNumber}:::${form.version}`
                      : ""
                  }
                  onChange={handleFormChange}
                  required
                >
                  <option value="">Select part</option>
                  {inventory?.map((item) => (
                    <option
                      key={`${item.productSalcompNumber}:::${item.version}`}
                      value={`${item.productSalcompNumber}:::${item.version}`}
                    >
                      {item.productSalcompNumber} - {item.version}{" "}
                      {item.productName}
                    </option>
                  ))}
                </select>
              </div>
              {selectedItem && (
                <>
                  <div className="form-row">
                    <label>City Distribution</label>
                    <table className="city-table">
                      <thead>
                        <tr>
                          <th>City</th>
                          <th>Current Quantity</th>
                          <th>New Quantity</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cities?.map((city) => {
                          const currentQuantity =
                            selectedItem.cityDistribution[city]?.quantity || 0;
                          const newQuantity =
                            form.cityDistribution[city]?.quantity ||
                            currentQuantity;

                          return (
                            <tr key={city}>
                              <td>
                                {city.charAt(0).toUpperCase() + city.slice(1)}
                              </td>
                              <td>{currentQuantity}</td>
                              <td>
                                <input
                                  name={city}
                                  type="number"
                                  value={newQuantity}
                                  onChange={handleFormChange}
                                  min={0}
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="form-row-wrap">
                    <p>Current Total Quantity: {selectedItem.quantity}</p>
                    <p>
                      New Total Quantity:{" "}
                      {getTotalQuantity({
                        cityDistribution: form.cityDistribution,
                      })}
                    </p>
                  </div>
                </>
              )}
              <div className="form-row-wrap">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-submit-btn">
                  Update Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add City Modal */}
      {modal.type === "addCity" && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Add City</h2>
            <form className="add-part-form" onSubmit={handleAddCity}>
              <div className="form-row">
                <label>City Name</label>
                <input
                  name="city"
                  value={form.city || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row-wrap">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-submit-btn">
                  Add City
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* employee requests Modal */}
      {modal.type === "employeeRequests" && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Checkout to Employees</h2>
            <form
              className="add-part-form"
              onSubmit={handleEmployeeRequestsCheckout}
            >
              <>
                <div className="form-row">
                  <label>Assign to Employee</label>
                  <input
                    name="employeeMailId"
                    type="text"
                    value={form.employeeMailId}
                    required
                    disabled
                  />
                </div>
              </>
              <div className="form-row">
                {console.log("quanityt in checkout page", modal)}
                <label>Quantity</label>
                <input
                  name="assignedQuantity"
                  type="number"
                  value={form.assignedQuantity ?? ""}
                  onChange={handleFormChange}
                  max={modal.data.quantityRequested}
                  required
                  min={0}
                  // max={modal.data?.cityDistribution["bengaluru"]?.quantity || 0}
                />
                <p>
                  Max quantity available:
                  {inventory.find(
                    (inv) =>
                      inv.productSalcompNumber === modal.data.requestedPartId
                  )?.cityDistribution?.bengaluru?.quantity ?? 0}
                </p>
              </div>
              <div className="form-row">
                <label>Sender Notes</label>
                <textarea
                  name="senderNotes"
                  value={form.senderNotes || ""}
                  onChange={handleFormChange}
                  maxLength={100}
                  require
                  rows={3}
                />
              </div>
              <div className="form-row-wrap">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-submit-btn">
                  Checkout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {modal.type === "checkout" && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Checkout from bengaluru</h2>
            <form className="add-part-form" onSubmit={handleCheckout}>
              {/* Checkbox to toggle */}
              <div className="form-row">
                <label>
                  <input
                    type="checkbox"
                    checked={form.assignToEmployee || false}
                    onChange={(e) =>
                      setForm({ ...form, assignToEmployee: e.target.checked })
                    }
                  />
                  Assign to Employee
                </label>
              </div>
              {!form.assignToEmployee && (
                <>
                  <div className="form-row">
                    <label>Destination Warehouse</label>
                    <select
                      name="destinationCity"
                      value={form.destinationCity || ""}
                      onChange={handleFormChange}
                      required
                    >
                      <option value="" disabled>
                        Select destination
                      </option>
                      {cities?.map(
                        (city) =>
                          city !== "bengaluru" && (
                            <option key={city} value={city}>
                              {city.charAt(0).toUpperCase() + city.slice(1)}
                            </option>
                          )
                      )}
                    </select>
                  </div>
                </>
              )}
              {form.assignToEmployee && (
                <>
                  <div className="form-row">
                    <label>Assign to Employee</label>
                    <select
                      name="employeeName"
                      value={form.employeeName || ""}
                      onChange={handleFormChange}
                      required
                    >
                      <option value="" disabled>
                        Select Employee
                      </option>
                      {employees?.map((emp) => (
                        <option key={emp.employeeId} value={emp.employeeName}>
                          {emp.employeeName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Extra fields for employee case */}
                  {/* <div className="form-row">
                    <label>Return Date</label>
                    <input
                      type="date"
                      name="returnDate"
                      value={form.returnDate || ""}
                      onChange={handleFormChange}
                    />
                  </div> */}
                  <div className="form-row">
                    <label>Parts to Return</label>
                    <input
                      type="number"
                      name="partsReturn"
                      value={form.partsReturn || ""}
                      onChange={handleFormChange}
                      min={0}
                      disabled={!form.quantity}
                      required={!!form.returnDate}
                    />
                  </div>
                  <div className="form-row">
                    <label>Reason</label>
                    <input
                      type="text"
                      name="reason"
                      value={form.reason || ""}
                      onChange={handleFormChange}
                      required
                      min={0}
                    />
                  </div>
                </>
              )}
              <div className="form-row">
                {console.log("quanityt in checkout page", form.quantity)}
                <label>Quantity</label>
                <input
                  name="quantity"
                  type="number"
                  value={form.quantity ?? ""}
                  onChange={handleFormChange}
                  required
                  min={0}
                  // max={modal.data?.cityDistribution["bengaluru"]?.quantity || 0}
                />
                <p>
                  Max quantity available:{" "}
                  {modal.data?.cityDistribution["bengaluru"]?.quantity || 0}
                </p>
                {form.quantity >
                  (modal.data?.cityDistribution["bengaluru"]?.quantity ||
                    0) && (
                  <p style={{ color: "red", fontSize: "12px" }}>
                    Quantity cannot exceed available stock
                  </p>
                )}
              </div>
              <div className="form-row">
                <label>Sender Notes</label>
                <textarea
                  name="senderNotes"
                  value={form.senderNotes || ""}
                  onChange={handleFormChange}
                  maxLength={100}
                  require
                  rows={3}
                />
              </div>
              <div className="form-row-wrap">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-submit-btn"
                  disabled={
                    form.quantity >
                      (modal.data?.cityDistribution["bengaluru"]?.quantity ||
                        0) || !form.quantity
                  }
                >
                  Checkout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Status Modal */}
      {modal.type === "delivered" && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Mark as Delivered</h2>
            <form className="add-part-form" onSubmit={handleDelivered}>
              <div className="form-row">
                <label>Received By</label>
                <input
                  name="receivedBy"
                  value={form.receivedBy || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row">
                <label>Received On</label>
                <input
                  name="receivedOn"
                  type="datetime-local"
                  value={form.receivedOn || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row">
                <label>Received Quantity</label>
                <input
                  name="receivedQuantity"
                  type="number"
                  value={form.receivedQuantity || ""}
                  onChange={handleFormChange}
                  required
                  min={0}
                  max={modal.data.sentQuantity}
                />
              </div>
              {console.log("modal", modal)}
              <p>Max quantity available: {modal.data.sentQuantity}</p>
              <div className="form-row">
                <label>Receiver Notes</label>
                <textarea
                  name="receiverNotes"
                  value={form.receiverNotes || ""}
                  onChange={handleFormChange}
                  maxLength={100}
                  rows={3}
                />
              </div>
              <div className="form-row-wrap">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-submit-btn">
                  Mark Delivered
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* employee return Modal */}
      {modal.type === "employeeReturn" && (
        <>
          {console.log("Form state at employeeReturn modal render:", form)}
          {console.log("modal data:", modal)}

          <div className="modal-overlay">
            <div className="modal-content">
              <h2>Employee Parts Return</h2>
              <form className="add-part-form" onSubmit={handleReturn}>
                <div className="form-row">
                  <label>Received By</label>
                  <input
                    name="receivedBy"
                    value={form.receivedBy || ""}
                    onChange={handleFormChange}
                    required
                  />
                </div>
                <div className="form-row">
                  <label>Received On</label>
                  <input
                    name="receivedOn"
                    type="datetime-local"
                    value={form.receivedOn || ""}
                    onChange={handleFormChange}
                    required
                  />
                </div>
                <div className="form-row">
                  <select
                    name="returnType"
                    defaultValue=""
                    onChange={handleFormChange}
                  >
                    <option value="">-- Select Return Type --</option>
                    <option value={employeeTransactionAction.return}>
                      Return
                    </option>
                    <option value={employeeTransactionAction.partialReturn}>
                      Partial Return
                    </option>
                    <option value={employeeTransactionAction.destroy}>
                      Destroy
                    </option>
                  </select>
                </div>
                <div className="form-row">
                  <p name="returnType">quantity held: {totalHeld}</p>
                </div>
                <div className="form-row">
                  <label>Received Quantity</label>
                  <input
                    name="receivedQuantity"
                    type="number"
                    value={
                      form.returnType === employeeTransactionAction.return
                        ? totalHeld
                        : form.returnType === employeeTransactionAction.destroy
                        ? 0
                        : form.receivedQuantity || ""
                    }
                    onChange={handleFormChange}
                    required
                    min={0}
                    max={totalHeld}
                    readOnly={
                      form.returnType === employeeTransactionAction.return ||
                      form.returnType === employeeTransactionAction.destroy
                    }
                  />
                </div>
                <div className="form-row">
                  <label>Destroyed Quantity</label>
                  <input
                    name="destroyedQuantity"
                    type="number"
                    value={
                      form.returnType === employeeTransactionAction.destroy
                        ? totalHeld
                        : form.destroyedQuantity || ""
                    }
                    onChange={handleFormChange}
                    required
                    min={0}
                    max={totalHeld}
                    disabled={
                      form.returnType === employeeTransactionAction.return
                    }
                  />
                </div>
                <div className="form-row">
                  <label>Receiver Notes</label>
                  <textarea
                    name="receiverNotes"
                    value={form.receiverNotes || ""}
                    onChange={handleFormChange}
                    maxLength={100}
                    rows={3}
                  />
                </div>
                <div className="form-row-wrap">
                  <button
                    type="button"
                    className="modal-cancel-btn"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="modal-submit-btn">
                    Return
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Add Employee */}
      {modal.type === "addEmployee" && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Add New Employee</h2>
            <form className="add-part-form" onSubmit={handleAddEmployee}>
              <div className="form-row">
                <label>Employee Id</label>
                <input
                  name="addEmployeeId"
                  value={form.employeeId || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row">
                <label>Employee Name</label>
                <input
                  name="addEmployeeName"
                  value={form.employeeName || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row">
                <label>Employee Mail Id</label>
                <input
                  name="addEmployeeMailId"
                  value={form.employeeMailId || ""}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row-wrap">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="modal-submit-btn">
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
