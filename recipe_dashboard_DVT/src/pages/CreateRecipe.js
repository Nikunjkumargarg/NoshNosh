import { useState, useEffect } from "react";
import * as FormConst from "../data/FormConst";
import AlertError from "../AlertError";
import AlertSuccess from "../AlertSuccess";
import "../App.css";
import Navbar from "./Navbar";
import Input from "../components/Input";
import Spice from "../components/Spice";
import Allergen from "../components/Allergen";
import Ingredients from "../components/Ingredients";
import FileInput from "../components/FileInput";
import { API_BASE_URL } from "../data/constants";
import { useNavigate } from "react-router-dom";
import MultiSelectDropdown from "../components/MultiSelectDropdown";
import SlotMerger from "../components/SlotMerger";

var finalRes = {};
let allergens = [];
const environment = localStorage.getItem("loginTypeRecipe");

const CreateRecipe = () => {
  const [inputs, setInputs] = useState(FormConst.initialInputs);
  const [slots, updateSlots] = useState([{ ...FormConst.ingredientObj }]);
  const [spices, setSpices] = useState(FormConst.initialSpices);
  const [submitting, setSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState("");
  const [formErrors, setFormErrors] = useState([]);
  const [previewDish, setPreviewDish] = useState();
  const [previewTray, setPreviewTray] = useState();
  const [previewLandscape, setPreviewLandscape] = useState();
  const [previewPortrait, setPreviewPortrait] = useState();
  const [categories, setCategories] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [cuisines, setCuisines] = useState([]);
  const [selectedCuisines, setSelectedCuisines] = useState([]);
  const [mergedSlots, setMergedSlots] = useState([]);
  const navigate = useNavigate();
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [pendingDishInfo, setPendingDishInfo] = useState(null);

  // const isValidSelection = (value) => value !== '-';
  // const [touched, setTouched] = useState(false);
  // const [courseValid, setCourseValid] = useState(false);
  // const [cuisineValid, setCuisineValid] = useState(false);
  // const [typeValid, setTypeValid] = useState(false);
  // const [consistencyValid, setConsistencyValid] = useState(false);
  // const [mainIngredientValid, setMainIngredientValid] = useState(false);
  // const [flavor1Valid, setFlavor1Valid] = useState(false);
  // const [flavor2Valid, setFlavor2Valid] = useState(false);

  const handleChange = (event) => {
    const { name, value, checked } = event.target;
    console.log("value", value);
    console.log("preparationtags", name);

    if (name === "DishName") {
      if (value.length > 100) {
        // Add error message if not already present
        setFormErrors((prev) => {
          if (!prev.includes("Dish name should not exceed 100 characters.")) {
            return [...prev, "Dish name should not exceed 100 characters."];
          }
          return prev;
        });
        return;
      } else {
        // Remove the error if the length is back within limit
        setFormErrors((prev) =>
          prev.filter(
            (msg) => msg !== "Dish name should not exceed 100 characters."
          )
        );
      }
    }
    

    if (name === "PreparationTags") {
      setInputs((prev) => {
        const currentTags = prev[name] || [];
        console.log("currenttags", currentTags);
        let updatedTags;
        if (checked) {
          if (currentTags.length >= 4) {
            alert("you can select a maximum of 4 preparation tags.");
            return prev;
          }
          updatedTags = [...currentTags, value];
        } else {
          updatedTags = currentTags.filter((tag) => tag !== value);
        }

        return { ...prev, [name]: updatedTags };
      });
      return;
    }

    if (name === "AdditionalInstructions") {
      const oldValue = inputs[name] || "";
      const prepTotal = slots.reduce(
        (sum, slot) => sum + (slot.prepInstructions?.length || 0),
        0
      );
      const newCharCount = value.length + prepTotal;
      const oldCharCount = oldValue.length + prepTotal;

      const newPointCount = countNumberedPoints(value);
      const oldPointCount = countNumberedPoints(oldValue);

      const isAddingText = value.length > oldValue.length;

      const charLimitExceeded = newCharCount > 1000 && isAddingText;
      const pointLimitExceeded = newPointCount > 10 && isAddingText;

      if (charLimitExceeded || pointLimitExceeded) return; // block only extra additions
    }
    setInputs((prevInputs) => ({ ...prevInputs, [name]: value }));
  };

  const updatePublishStatus = async (shouldPublish, dishInfo) => {
    try {
      const updated_dish = {
        ...dishInfo,
        isPublished: shouldPublish,
        publishHistory: [
          ...(dishInfo.publishHistory || []),
          {
            action: shouldPublish ? "Published" : "Unpublished",
            timestamp: Math.floor(Date.now() / 1000),
            editor: localStorage.getItem("user"),
          },
        ].sort((a, b) => a.timestamp - b.timestamp),
      };

      // Update dish
      await fetch(`${API_BASE_URL}/dish`, {
        method: "PATCH",
        body: JSON.stringify(updated_dish),
      });

      // Update dish-features
      const res = await fetch(
        `${API_BASE_URL}/dish-features/dishID?DishID=${dishInfo.DishID}`
      );
      const data = await res.json();

      const updatedFeatures = { ...data, isPublished: shouldPublish };

      await fetch(`${API_BASE_URL}/dish-features`, {
        method: "PATCH",
        body: JSON.stringify(updatedFeatures),
      });

      alert(`Dish ${shouldPublish ? "Published" : "Unpublished"} successfully`);
    } catch (err) {
      console.error("Error updating publish status:", err);
      alert("Error updating publish status: " + err.message);
    }
  };

  const getCharCountStyle = () => {
    const total = getTotalCharCount();
    const points = countNumberedPoints();

    if (total == 1000 || points == 10) {
      return {
        message: "Limit exceeded: Max 1000 characters or 10 numbered points.",
      };
    }

    return { message: null };
  };

  const getCharColor = () => {
    const total = getTotalCharCount();
    if (total == 1000) return "red";
    if (total > 900) return "orange";
    return "black";
  };

  const getPointColor = () => {
    const points = countNumberedPoints();
    if (points == 10) return "red";
    if (points > 8) return "orange";
    return "black";
  };

  const getTotalCharCount = () => {
    const additional = inputs["AdditionalInstructions"]?.length || 0;
    const prepTotal = slots.reduce(
      (sum, slot) => sum + (slot.prepInstructions?.length || 0),
      0
    );
    return additional + prepTotal;
  };

  const countNumberedPoints = (newAdditionalText = null) => {
    const additional =
      (newAdditionalText ?? inputs["AdditionalInstructions"]) || "";
    const prepInstructionsText = slots
      .map((slot) => slot.prepInstructions || "")
      .join("\n");

    const combinedText = additional + "\n" + prepInstructionsText;

    const matches = combinedText.match(/^\s*\d+\./gm);
    return matches ? matches.length : 0;
  };

  const handleAllergenBoxClick = (e) => {
    let element = document.getElementById(`allergen#${e.target.innerText}`);
    let index = allergens.indexOf(e.target.innerText);
    if (index !== -1) {
      element.style.backgroundColor = "white";
      element.style.color = "black";
      allergens.splice(index, 1);
    } else {
      element.style.backgroundColor = "grey";
      element.style.color = "white";
      allergens.push(e.target.innerText);
    }
  };

  const handleSpiceQtyChange = (event) => {
    const { name, value } = event.target;
    let qty = Number(document.getElementById(name).innerText);
    qty = value === "+" ? ++qty : qty > 0 ? --qty : qty;
    setSpices((prev) => ({
      ...prev,
      [name]: "" + qty,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    console.log("start");

    // Validate merged slots
    for (let group of mergedSlots) {
      if (group.length < 2) {
        alert(
          "Each merged slot group must contain at least 2 slots. Please fix the slot merging configuration."
        );
        setSubmitting(false);
        return;
      }
    }
    // setTouched(true);
    // if ( !courseValid || !cuisineValid || !typeValid || !consistencyValid
    //   || !mainIngredientValid || !flavor1Valid || !flavor2Valid
    // ) {
    //   setFormErrors(['Please correct the errors in the form.']);
    //   return;
    // }

    try {
      setTimeout(() => {
        setSubmitting(false);
      }, 100000);

      fetch(`${API_BASE_URL}/dish?DishID=Metadata&SK=DishSerial`)
        .then((data) => data.json())
        .then((res) => {
          console.log(res);
          // if (FormConst.typeMap[inputs['Type']] == '-' || FormConst.cuisineMap[inputs['Cuisine']] == '-' || FormConst.courseMap[inputs['Course']] == '-'){
          //   window.alert("you have the id field component -")
          // }
          let dishId = [
            res["NextSerial"],
            FormConst.typeMap[inputs["Type"]],
            FormConst.cuisineMap[inputs["Cuisine"]],
            FormConst.courseMap[inputs["Course"]],
          ].join("-");

          const dish_info = {
            DishID: dishId,
            SK: `INFO#${dishId}`,
            Allergens: allergens,
            AvgStar: "0",
            averageRating: "0",
            CookTime: inputs["CookTime"],
            PrepTime: inputs["PrepTime"],
            PrepDifficulty: inputs["PrepDifficulty"],
            IngredientDependent: inputs["IngredientDependent"] === "true",
            Course: inputs["Course"],
            Creator: inputs["Creator"],
            Cuisine: inputs["Cuisine"],
            Dishfolder: inputs["DishID"],
            DishImage: `${dishId}/${dishId}-IMG.webp`,
            DishName: inputs["DishName"],
            Recipes: [`${inputs["Servings"]}-${inputs["Version"]}`],
            Region: [],
            ReviewCount: "0",
            TrayImage: `${dishId}/${dishId}-TRY.webp`,
            Type: inputs["Type"],
            isPublished: false,
            Consistency: inputs["Consistency"],
            MainIngredient: inputs["MainIngredient"],
            Flavor1: inputs["Flavor1"],
            Flavor2: inputs["Flavor2"],
            Category: inputs["Category"],
            DishDescription: inputs["DishDescription"],
            DishTrivia: inputs["DishTrivia"],
            CreatedOn: Math.floor(Date.now() / 1000).toString(),
            LandscapeImage: inputs["landscape_image"]
              ? `${dishId}/${dishId}-LND.webp`
              : null,
            PortraitImage: inputs["portrait_image"]
              ? `${dishId}/${dishId}-PRT.webp`
              : null,
            CookTimeServingWise: {
              [inputs["Servings"]]: inputs["CookTime"],
            },
            IngredientIds: [...new Set(slots.map((obj) => obj.id))],
            Ingredients: [...new Set(slots.map((obj) => obj.Ingredient))],
            PreparationTags: inputs["PreparationTags"] || [],
            Tag: "INFO",
          };

          const dishFeaturesData = {
            DishID: dishId,
            Consistency: inputs["Consistency"],
            MainIngredient: inputs["MainIngredient"],
            Flavor1: inputs["Flavor1"],
            Flavor2: inputs["Flavor2"],
            Type: inputs["Type"],
            Course: inputs["Course"],
            Cuisine: inputs["Cuisine"],
            DishName: inputs["DishName"],
            isPublished: false,
            Category: inputs["Category"],
          };

          const finalSlots = {
            Slot1: [],
            Slot2: [],
            Slot3: [],
            Slot4: [],
            Slot5: [],
          };

          slots.forEach((obj) => {
            if ("Slot" in obj) {
              const { Slot, ...rest } = obj; // Create a new object without 'Slot'
              finalSlots[`Slot${obj["Slot"]}`].push(rest); // Push the modified object
            }
          });

          const dish_recipe = {
            DishID: dish_info["DishID"],
            SK: `RECIPE#${dish_info["DishID"]}-${inputs["Servings"]}-${inputs["Version"]}`,
            "Additional Instructions":
              inputs["AdditionalInstructions"].split(","),
            CookTime: inputs["CookTime"],
            Developer: "Nosh",
            ElecUnits: "-",
            Ingredients: {
              ExtraIngredients: [],
              Liquid: {
                Oil: inputs["Oil"],
                Water: inputs["Water"],
              },
              Slots: finalSlots,
              Spice: spices,
            },
            Nutrition: {},
            PrepTime: inputs["PrepTime"],
            Quantity: "0",
            Recipefile: `${dish_info["DishID"]}/${dish_info["DishID"]}.recipe`,
            RecipeID: `${dish_info["DishID"]}-${inputs["Servings"]}-${inputs["Version"]}`,
            Servings: inputs["Servings"],
            ServingSize: "",
            Version: inputs["Version"],
            CookMoreInstructions: {
              stove_heat:
                inputs["stove_heat"] !== undefined
                  ? inputs["stove_heat"].toString()
                  : "4",
              stove_command:
                inputs["stove_command"] !== undefined
                  ? inputs["stove_command"]
                  : "mix",
            },
            Tag: "RECIPE",
            MergedSlots: mergedSlots,
          };

          finalRes["dish_info"] = dish_info;
          finalRes["dish_recipe"] = dish_recipe;
          finalRes["dish_image"] = inputs["dish_image"];
          finalRes["tray_image"] = inputs["tray_image"];
          finalRes["recipe_file"] = inputs["recipe_file"];
          finalRes["landscape_image"] = inputs["landscape_image"];
          finalRes["portrait_image"] = inputs["portrait_image"];
          finalRes["mergedSlots"] = mergedSlots;

          finalRes["user"] = localStorage.getItem("user");

          console.log(finalRes);
          fetch(`${API_BASE_URL}/dish/recipe-dashboard`, {
            method: "POST",
            body: JSON.stringify(finalRes),
          })
            .then(function (res) {
              return res.json();
            })
            .then(function (data) {
              console.log(JSON.stringify(data));
              if (data.message !== "Successfully submitted") {
                setSubmitting(false);
                throw new Error(data?.errors?.join(""));
              }
            });

          if (environment != "us") {
            fetch(`${API_BASE_URL}/dish-features`, {
              method: "POST",
              body: JSON.stringify(dishFeaturesData),
            })
              .then(function (res) {
                return res.json();
              })
              .then(function (data) {
                console.log(JSON.stringify(data));
              });
          }

          setFormSuccess("Dish Created - " + dish_info["DishID"]);
          alert(
            `Dish Created - ${dish_info["DishID"]} - ${dish_info["DishName"]}`
          );
          setPendingDishInfo(dish_info);
          setShowPublishModal(true);
          // setSubmitting(false);
        });
    } catch (err) {
      handleErrors(err);
    }
  };

  const resetSelectUtil = (className) => {
    const elements = document.getElementsByClassName(className);
    for (let i = 0; i < elements.length; i++) {
      elements[i].selectedIndex = 0;
    }
  };

  const handleErrors = (err) => {
    if (err.response.data && err.response.data.errors) {
      // Handle validation errors
      const { errors } = err.response.data;

      let errorMsg = [];
      for (let error of errors) {
        const { msg } = error;

        errorMsg.push(msg);
      }

      setFormErrors(errorMsg);
    } else {
      // Handle generic error
      setFormErrors(["Oops, there was an error!"]);
    }
  };

  function handleFileSelect(event) {
    let name = event.target.name;
    const file = event.target.files[0];
    const filesize = file.size;

    if (name === "landscape_image" || name === "portrait_image") {
      if (filesize > 1 * 1024 * 1024) {
        window.alert("File size cannot be greater than 1mb");
        event.target.value = "";
        if (name === "landscape_image") {
          setPreviewLandscape(null);
        }
        if (name === "portrait_image") {
          setPreviewPortrait(null);
        }
        return;
      }

      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = function () {
        let isValid = true;
        if (
          name === "landscape_image" &&
          (this.width !== 720 || this.height !== 540)
        ) {
          window.alert("Landscape image must be 720x540 pixels");
          isValid = false;
        }
        if (
          name === "portrait_image" &&
          (this.width !== 540 || this.height !== 720)
        ) {
          window.alert("Portrait image must be 540x720 pixels");
          isValid = false;
        }

        if (!isValid) {
          event.target.value = "";
          if (name === "landscape_image") {
            setPreviewLandscape(null);
          }
          if (name === "portrait_image") {
            setPreviewPortrait(null);
          }
          return;
        }

        const reader = new FileReader();
        setFormErrors([]);
        setFormSuccess("");
        reader.onload = function handleFileLoad(e) {
          inputs[name] = e.target.result;
          if (name === "landscape_image") {
            setPreviewLandscape(inputs[name]);
          }
          if (name === "portrait_image") {
            setPreviewPortrait(inputs[name]);
          }
        };
        reader.readAsDataURL(file);
      };
    } else {
      if (filesize > 500 * 1024) {
        window.alert("File size cannot be greater than 500KB");
        event.target.value = "";
        if (name === "tray_image") {
          setPreviewTray(null);
        }
        if (name === "dish_image") {
          setPreviewDish(null);
        }
        return;
      }

      const reader = new FileReader();
      setFormErrors([]);
      setFormSuccess("");
      reader.onload = function handleFileLoad(e) {
        inputs[name] = e.target.result;
        if (name === "dish_image") {
          setPreviewDish(inputs[name]);
        }
        if (name === "tray_image") {
          setPreviewTray(inputs[name]);
        }
      };
      reader.readAsDataURL(file);
    }
  }

  const handleReset = () => {
    setInputs(FormConst.initialInputs);
    finalRes = {};

    FormConst.resetInputUtil("input-file");
    FormConst.resetInputUtil("input");
    FormConst.resetInputUtil("ingredientInput");
    resetSelectUtil("ingredientSelect");
    resetSelectUtil("inputSelect");
    const ele = document.getElementsByClassName("allergenbox");
    allergens = [];

    for (let i = 0; i < ele.length; i++) {
      ele[i].style.color = "black";
      ele[i].style.backgroundColor = "white";
    }

    setSpices(FormConst.initialSpices);
    updateSlots([{ ...FormConst.ingredientObj }]);
    document.getElementById(`id#0`).readOnly = false;
    document.getElementById(`Ingredient Type#0`).readOnly = false;
    document.getElementById(`Unit#0`).readOnly = false;
    document.getElementById(`Shopping Unit#0`).readOnly = false;
    document.getElementById(`Factor#0`).readOnly = false;
    document.getElementById(`Source#0`).readOnly = false;
  };

  const getAllCategories = async () => {
    const response = await fetch(`${API_BASE_URL}/dish-categories/all`);
    const data = await response.json();
    console.log(data);
    setCategories(data);
  };

  const getAllCuisines = async () => {
    const response = await fetch(`${API_BASE_URL}/cuisines/all`);
    const data = await response.json();
    setCuisines(data);
  };

  useEffect(() => {
    getAllCategories();
    getAllCuisines();
  }, []);

  const { message } = getCharCountStyle();
  const totalPoints = countNumberedPoints();
  const charColor = getCharColor();
  const pointColor = getPointColor();

  return (
    <>
      <Navbar />
      <div className="container">
        <form onSubmit={handleSubmit} className="form">
          <AlertSuccess success={formSuccess} />
          <AlertError
            errors={formErrors.filter(
              (msg) => msg !== "Dish name should not exceed 100 characters."
            )}
          />
          <Input
            label="Dish Name"
            name="DishName"
            value={inputs["DishName"]}
            change={handleChange}
          />
          {formErrors.includes(
            "Dish name should not exceed 100 characters."
          ) && (
            <p style={{ color: "red", fontSize: "0.9rem" }}>
              Dish name should not exceed 100 characters.
            </p>
          )}
          <div>
            <label>
              Additional Instructions (E.g. Instruction 1, Instruction 2,
              Instruction 3,...)
            </label>
            <textarea
              name="AdditionalInstructions"
              value={inputs["AdditionalInstructions"]}
              onChange={handleChange}
              rows="4"
              style={{
                height: "auto",
                lineHeight: "1.5",
                resize: "none",
              }}
            ></textarea>
            <p style={{ color: charColor, fontSize: "12px" }}>
              {getTotalCharCount()} / 1000 characters used
            </p>

            <p style={{ color: pointColor, fontSize: "12px" }}>
              {totalPoints} / 10 points used
            </p>

            {message && (
              <p
                style={{
                  color: "red",
                  fontSize: "12px",
                  fontWeight: "bold",
                  marginTop: "2px",
                }}
              >
                {message}
              </p>
            )}
          </div>
          <div>
            <label>Dish Description</label>
            <textarea
              name="DishDescription"
              value={inputs["DishDescription"]}
              onChange={handleChange}
              rows="4"
              style={{
                height: "auto",
                lineHeight: "1.5",
                resize: "none",
              }}
            ></textarea>
          </div>
          <div>
            <label>Dish Trivia</label>
            <textarea
              name="DishTrivia"
              value={inputs["DishTrivia"]}
              onChange={handleChange}
              rows="4"
              style={{
                height: "auto",
                lineHeight: "1.5",
                resize: "none",
              }}
            ></textarea>
          </div>
          <Input
            label="Cook Time"
            name="CookTime"
            value={inputs["CookTime"]}
            change={handleChange}
          />
          <Input
            label="Prep Time"
            name="PrepTime"
            value={inputs["PrepTime"]}
            change={handleChange}
            required
          />
          <div>
            <label>Prep Difficulty</label>
            <br />
            <select
              name="PrepDifficulty"
              value={inputs["PrepDifficulty"]}
              onChange={handleChange}
              className="inputSelect"
              required
            >
              <option value=""></option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <div>
            <label>Ingredient Dependent Dish</label>
            <br />
            <select
              name="IngredientDependent"
              value={inputs["IngredientDependent"]}
              onChange={handleChange}
              className="inputSelect"
              required
            >
              <option value={null}></option>
              <option value={true}>Yes</option>
              <option value={false}>No</option>
            </select>
          </div>
          <Input
            label="Version"
            name="Version"
            value={inputs["Version"]}
            change={handleChange}
          />
          <Input
            label="Creator"
            name="Creator"
            value={inputs["Creator"]}
            change={handleChange}
          />
          <Input
            label="Oil"
            name="Oil"
            value={inputs["Oil"]}
            change={handleChange}
          />
          <Input
            label="Water"
            name="Water"
            value={inputs["Water"]}
            change={handleChange}
          />
          <div>
            <label>Course</label>
            <br />
            <select
              name="Course"
              value={inputs["Course"]}
              className="inputSelect"
              onChange={(e) => {
                handleChange(e);
                // setCourseValid(isValidSelection(e.target.value));
              }}
              required
            >
              {FormConst.courseOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            {/* {!courseValid && touched && <div className="error-message">Please select a valid Course.</div>} */}
          </div>
          <div>
            <label>Cuisine</label>
            <br />
            <select
              name="Cuisine"
              value={inputs["Cuisine"]}
              className="inputSelect"
              onChange={(e) => {
                handleChange(e);
                // setCuisineValid(isValidSelection(e.target.value));
              }}
              required
            >
              {FormConst.cuisineOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            {/* {!cuisineValid && touched && <div className="error-message">Please select a valid Cuisine.</div>} */}
          </div>
          <div>
            <label>Dish Type</label>
            <br />
            <select
              name="Type"
              value={inputs["Type"]}
              className="inputSelect"
              onChange={(e) => {
                handleChange(e);
                // setTypeValid(isValidSelection(e.target.value));
              }}
              required
            >
              {FormConst.dishTypeOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            {/* {!typeValid && touched && <div className="error-message">Please select a valid Dish Type.</div>} */}
          </div>
          {/*
          {environment === 'production' && (
            <div>
              <label>Dish Category</label><br/>
              <select
                name="DishCategory"
                value={inputs['DishCategory']}
                className='inputSelect'
                onChange={handleChange}
                required
              >
                {categories.map((Category) => <option key={Category.CategoryId}>{Category.CategoryName}</option>)}
              </select>
            </div>
          )}

          <div>
            <label>Dish Cuisine</label><br/>
            <MultiSelectDropdown
              options={cuisines}
              selectedValues={selectedCuisines}
              onChange={setSelectedCuisines}
              idField="CuisineId"
              nameField="CuisineName"
            />
          </div>
          */}
          <div>
            <label>Consistency</label>
            <br />
            <select
              name="Consistency"
              value={inputs["Consistency"]}
              className="inputSelect"
              onChange={(e) => {
                handleChange(e);
                // setConsistencyValid(isValidSelection(e.target.value));
              }}
              required
            >
              {FormConst.consistencyOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            {/* {!consistencyValid && touched && <div className="error-message">Please select a valid Consistency.</div>} */}
          </div>
          <div>
            <label>Main Ingredient</label>
            <br />
            <select
              name="MainIngredient"
              value={inputs["MainIngredient"]}
              className="inputSelect"
              onChange={(e) => {
                handleChange(e);
                // setMainIngredientValid(isValidSelection(e.target.value));
              }}
              required
            >
              {FormConst.ingredientsFamilyOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            {/* {!mainIngredientValid && touched && <div className="error-message">Please select a valid Main Ingredient.</div>} */}
          </div>
          <div style={{ marginTop: "15px", marginBottom: "15px" }}>
            <label>Preparation Tags</label>
            <br />
            <br />
            {FormConst.preparationTags.map((tag) => {
              return (
                <label
                  key={tag}
                  style={{ display: "inline-block", marginRight: "10px" }}
                >
                  <input
                    type="checkbox"
                    name="PreparationTags"
                    value={tag}
                    checked={inputs["PreparationTags"]?.includes(tag)}
                    onChange={handleChange}
                  />
                  {tag}
                </label>
              );
            })}

            {/* {!mainIngredientValid && touched && <div className="error-message">Please select a valid Main Ingredient.</div>} */}
          </div>
          <div>
            <label>Flavor 1</label>
            <br />
            <select
              name="Flavor1"
              value={inputs["Flavor1"]}
              className="inputSelect"
              onChange={(e) => {
                handleChange(e);
                // setFlavor1Valid(isValidSelection(e.target.value));
              }}
              required
            >
              {FormConst.flavorOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            {/* {!flavor1Valid && touched && <div className="error-message">Please select a valid Flavor 1.</div>} */}
          </div>
          <div>
            <label>Flavor 2</label>
            <br />
            <select
              name="Flavor2"
              value={inputs["Flavor2"]}
              className="inputSelect"
              onChange={(e) => {
                handleChange(e);
                // setFlavor2Valid(isValidSelection(e.target.value));
              }}
              required
            >
              {FormConst.flavorOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            {/* {!flavor2Valid && touched && <div className="error-message">Please select a valid Flavor 2.</div>} */}
          </div>
          <div>
            <label>Category</label>
            <br />
            <select
              name="Category"
              value={inputs["Category"]}
              className="inputSelect"
              onChange={handleChange}
              required
            >
              {FormConst.categoryOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Servings</label>
            <br />
            <select
              name="Servings"
              value={inputs["Servings"]}
              className="inputSelect"
              // required
              onChange={handleChange}
            >
              {FormConst.servingsOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Ingredients</label>
            <br />
            <Ingredients
              slots={slots}
              updateSlots={updateSlots}
              getTotalCharCount={getTotalCharCount}
              getCharCountStyle={getCharCountStyle}
              countNumberedPoints={countNumberedPoints}
              getPointColor={getPointColor}
              getCharColor={getCharColor}
              inputs={inputs}
            />
          </div>
          <div>
            <label>Merge Slots</label>
            <SlotMerger slots={slots} onMergeChange={setMergedSlots} />
          </div>
          <div>
            <label>Allergens</label>
            <div className="allergens">
              {FormConst.allergensNames.map((name) => (
                <Allergen
                  key={name}
                  name={name}
                  onclick={handleAllergenBoxClick}
                />
              ))}
            </div>
          </div>
          <div>
            <label>Spices</label>
            <div className="spices">
              {Object.keys(FormConst.initialSpices).map((name, i) => (
                <Spice
                  key={i}
                  name={name}
                  value={spices[name]}
                  onclick={handleSpiceQtyChange}
                />
              ))}
            </div>
          </div>
          <div className="file-input">
            <div className="image-preview">
              <FileInput
                name="tray_image"
                label="Tray Image"
                required={true}
                onchange={handleFileSelect}
              />
              {inputs["tray_image"] && <img src={previewTray} alt="tray" />}
            </div>

            <div className="image-preview">
              <FileInput
                name="dish_image"
                label="Dish Image"
                required={true}
                onchange={handleFileSelect}
              />
              {inputs["dish_image"] && <img src={previewDish} alt="dish" />}
            </div>

            <div className="recipe-preview">
              <FileInput
                name="recipe_file"
                label="Recipe File"
                required={true}
                onchange={handleFileSelect}
              />
            </div>

            <div className="image-preview">
              <FileInput
                name="landscape_image"
                label="Landscape Image"
                onchange={handleFileSelect}
              />
              {inputs["landscape_image"] && (
                <img src={previewLandscape} alt="landscape" />
              )}
            </div>

            <div className="image-preview">
              <FileInput
                name="portrait_image"
                label="Portrait Image"
                onchange={handleFileSelect}
              />
              {inputs["portrait_image"] && (
                <img src={previewPortrait} alt="portrait" />
              )}
            </div>
          </div>
          <label>Cook More Instructions</label>
          <div className="ingredients">
            <div className="ingredientsRow">
              <div className="ingredientName">
                <select
                  name="stove_heat"
                  value={inputs["stove_heat"]}
                  className="ingredientInput"
                  onChange={handleChange}
                  defaultValue={4}
                >
                  {[2, 3, 4, 5, 6].map((stove_heat) => (
                    <option key={stove_heat} value={stove_heat}>
                      {stove_heat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ingredientName">
                <select
                  name="stove_command"
                  value={inputs["stove_command"]}
                  className="ingredientInput"
                  onChange={handleChange}
                >
                  {FormConst.stoveCommands.map((stove_command) => (
                    <option key={stove_command} value={stove_command}>
                      {stove_command}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="btn">
            <input
              type="button"
              className="reset-btn"
              value="Reset"
              onClick={handleReset}
            />
            {submitting ? (
              <input
                type="button"
                disabled
                className="submitting-btn"
                value="Submitting..."
              />
            ) : (
              <input
                type="button"
                className="submit-btn"
                value="Submit"
                onClick={(e) => handleSubmit(e)}
              />
            )}
          </div>
        </form>
      </div>
      {showPublishModal && pendingDishInfo && (
        <div className="publish-modal-backdrop">
          <div className="publish-modal">
            <h3>Do you want to publish?</h3>
            <div className="modal-buttons">
              <button
                onClick={async () => {
                  await updatePublishStatus(true, pendingDishInfo);
                  setShowPublishModal(false);
                  navigate("/");
                }}
              >
                Yes
              </button>
              <button
                onClick={async () => {
                  await updatePublishStatus(false, pendingDishInfo);
                  setShowPublishModal(false);
                  navigate("/");
                }}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CreateRecipe;
