import React, { useEffect, useState } from "react";
import * as FormConst from "../data/FormConst";
import AlertError from "../AlertError";
import AlertSuccess from "../AlertSuccess";
import "../App.css";
import Navbar from "./Navbar";
import Input from "../components/Input";
import Spice from "../components/Spice";
import Allergen from "../components/Allergen";
import IngredientsEdit from "../components/IngredientsEdit";
import FileInput from "../components/FileInput";
import {
  API_BASE_URL,
  API_BASE_URL_PRODUCTION,
  S3_BUCKET,
  IS_ADMIN,
} from "../data/constants";
import { useNavigate, useLocation } from "react-router-dom";
import MultiSelectDropdown from "../components/MultiSelectDropdown";
import SlotMerger from "../components/SlotMerger";

const environment = localStorage.getItem("loginTypeRecipe");
const isDisabled = !IS_ADMIN;

var finalRes = {};
const EditRecipe = () => {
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
  const { state } = useLocation();
  const { recipesData } = state;
  const [allergens, setAllergens] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [cuisines, setCuisines] = useState([]);
  const [selectedCuisines, setSelectedCuisines] = useState([]);
  const [existingCategories, setExistingCategories] = useState([]);
  const [mergedSlots, setMergedSlots] = useState([]);
  const [info, setInfo] = useState(state.Info || {});
  const [recipe, setRecipe] = useState(state.Recipe || {});
  const [publishNow, setPublishNow] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [pendingDishInfo, setPendingDishInfo] = useState(null);

  const navigate = useNavigate();

  console.log("------------RecipesData-----------", recipesData);

  const fetchImageUrl = async (dishUrl, trayUrl, landscapeUrl, portraitUrl) => {
    try {
      const fetchAndSetImage = async (url, setter) => {
        if (!url) return;
        const response = await fetch(
          `${API_BASE_URL_PRODUCTION}/presigned-url?bucket=${S3_BUCKET}&key=${url}`,
          {
            method: "GET",
            headers: {
              "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
            },
          }
        );

        if (!response.ok) {
          throw new Error(`Error fetching image: ${url}`);
        }

        const imageUrl = await response.json();
        setter(imageUrl);
      };

      await Promise.all([
        fetchAndSetImage(dishUrl, setPreviewDish),
        fetchAndSetImage(trayUrl, setPreviewTray),
        fetchAndSetImage(landscapeUrl, setPreviewLandscape),
        fetchAndSetImage(portraitUrl, setPreviewPortrait),
      ]);
    } catch (error) {
      console.error("Error fetching image URLs:", error);
    }
  };

  useEffect(() => {
    console.log("state: ", state);

    for (let i in FormConst.initialInputs) {
      if (info[i]) setInputs((prev) => ({ ...prev, [i]: info[i] }));
      if (recipe[i]) setInputs((prev) => ({ ...prev, [i]: recipe[i] }));
    }
    setAllergens(info["Allergens"]);

    const temp = recipe["Ingredients"]["Slots"];
    const arr = [];
    for (let slot in temp) {
      let slotArr = temp[slot];
      for (let i = 0; i < slotArr.length; i++) {
        slotArr[i]["Slot"] = slot[slot.length - 1];
      }
      arr.push(...slotArr);
    }
    updateSlots(arr);

    setInputs((prev) => ({
      ...prev,
      dish_image: " ",
      tray_image: " ",
      landscape_image: " ",
      portrait_image: " ",
    }));

    const cookMoreInstructions = recipe["CookMoreInstructions"];

    setInputs((prev) => ({
      ...prev,
      Oil:
        recipe["Ingredients"]["Liquid"]["Oil"] !== undefined
          ? recipe["Ingredients"]["Liquid"]["Oil"]
          : "0",
      Water:
        recipe["Ingredients"]["Liquid"]["Water"] !== undefined
          ? recipe["Ingredients"]["Liquid"]["Water"]
          : "0",
      AdditionalInstructions: recipe["Additional Instructions"].join(","),
      stove_heat:
        cookMoreInstructions?.["stove_heat"] !== undefined
          ? cookMoreInstructions["stove_heat"].toString()
          : "4",
      stove_command:
        cookMoreInstructions?.["stove_command"] !== undefined
          ? cookMoreInstructions["stove_command"]
          : "mix",
    }));

    if (recipe["MergedSlots"]) {
      setMergedSlots(recipe["MergedSlots"]);
    }
    fetchImageUrl(
      info["DishImage"],
      info["TrayImage"],
      info["LandscapeImage"],
      info["PortraitImage"]
    );
    // setPreviewTray(trayUrl);
  }, [state, updateSlots, setPreviewDish, setPreviewTray, recipe]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    if (name === "DishName") {
      // Determine if user is adding or deleting
      const isAdding = value.length > inputs[name].length;

      if (isAdding && value.length > 100) {
        // Don’t allow more than 100 chars
        setFormErrors((prev) => {
          if (!prev.includes("Dish name should not exceed 100 characters.")) {
            return [...prev, "Dish name should not exceed 100 characters."];
          }
          return prev;
        });
        return; // block only extra additions
      } else {
        // Update input state for normal typing or deletion
        setInputs((prev) => ({ ...prev, [name]: value }));

        // Remove error if back within limit
        if (value.length <= 100) {
          setFormErrors((prev) =>
            prev.filter(
              (msg) => msg !== "Dish name should not exceed 100 characters."
            )
          );
        }
      }
      return;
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
    setInputs((prevInputs) => ({ ...prevInputs, [name]: value }));
  };

  const handleAllergenBoxClick = (allergenName) => {
    const index = allergens.indexOf(allergenName);
    if (index !== -1) {
      setAllergens((prevAllergens) =>
        prevAllergens.filter((item) => item !== allergenName)
      );
    } else {
      setAllergens((prevAllergens) => [...prevAllergens, allergenName]);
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

  const handleCategorySave = async () => {
    const removedCategories = existingCategories.filter(
      (catId) => !selectedCategories.includes(catId)
    );

    // Get newly added categories
    const addedCategories = selectedCategories.filter(
      (catId) => !existingCategories.includes(catId)
    );

    try {
      // Handle removed categories
      for (const categoryId of removedCategories) {
        const category = categories.find(
          (cat) => cat.CategoryId === categoryId
        );
        if (category) {
          const updatedDishes = category.AssociatedDishes.filter(
            (dishId) => dishId !== info["DishID"]
          );

          await fetch(`${API_BASE_URL}/dish-categories/`, {
            method: "PATCH",
            body: JSON.stringify({
              CategoryId: categoryId,
              AssociatedDishes: updatedDishes,
            }),
          });
        }
      }

      // Handle added categories
      for (const categoryId of addedCategories) {
        const category = categories.find(
          (cat) => cat.CategoryId === categoryId
        );
        if (category) {
          const updatedDishes = [...category.AssociatedDishes, info["DishID"]];

          await fetch(`${API_BASE_URL}/dish-categories/`, {
            method: "PATCH",
            body: JSON.stringify({
              CategoryId: categoryId,
              AssociatedDishes: updatedDishes,
            }),
          });
        }
      }
    } catch (error) {
      console.error("Error updating categories:", error);
      window.alert("Error updating categories");
    }
  };

  const updatePublishStatus = async (shouldPublish, dishInfo) => {
    try {
      console.log("dish infoo", dishInfo);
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
      console.log("updated dish infooo", updated_dish);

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

  const slotsBackup = JSON.parse(JSON.stringify(slots));
  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("inputs: ", inputs);
    try {
      setTimeout(() => {
        setSubmitting(false);
      }, 100000);

      // fetch('https://a5morsuyy6.execute-api.ap-south-1.amazonaws.com/dev/dish?DishID=Metadata&SK=DishSerial')
      // .then((data) => data.json())
      // .then((res) => {

      const dish_info = {
        DishID: info["DishID"],
        SK: info["SK"],
        Allergens: allergens,
        // "AvgStar": "4",
        CookTime: inputs["CookTime"],
        PrepTime: inputs["PrepTime"],
        PrepDifficulty: inputs["PrepDifficulty"],
        IngredientDependent: inputs["IngredientDependent"],
        Course: inputs["Course"],
        Creator: inputs["Creator"],
        Cuisine: inputs["Cuisine"],
        // "Dishfolder": state['Info']['Dishfolder'],
        // "DishImage": state['Info']['DishImage'],
        DishName: inputs["DishName"],
        // "Recipes": [
        //   `${inputs["Servings"]}-${inputs["Version"]}`
        // ],
        // "Region": [],
        // "ReviewCount": "0",
        TrayImage: info["TrayImage"],
        Type: inputs["Type"],
        Consistency: inputs["Consistency"],
        MainIngredient: inputs["MainIngredient"],
        Flavor1: inputs["Flavor1"],
        Flavor2: inputs["Flavor2"],
        Category: inputs["Category"],
        DishDescription: inputs["DishDescription"],
        DishTrivia: inputs["DishTrivia"],
        DishCategories: selectedCategories,
        LandscapeImage: inputs["landscape_image"]
          ? `${info["DishID"]}/${info["DishID"]}-LND.webp`
          : null,
        PortraitImage: inputs["portrait_image"]
          ? `${info["DishID"]}/${info["DishID"]}-PRT.webp`
          : null,
        CookTimeServingWise: {
          ...info["CookTimeServingWise"],
          [inputs["Servings"]]: inputs["CookTime"],
        },
        IngredientIds: [...new Set(slots.map((obj) => obj.id))],
        Ingredients: [...new Set(slots.map((obj) => obj.Ingredient))],
        Tag: "INFO",
        PreparationTags: inputs["PreparationTags"] || [],
      };

      const dishFeaturesData = {
        DishID: info["DishID"],
        Consistency: inputs["Consistency"],
        MainIngredient: inputs["MainIngredient"],
        Flavor1: inputs["Flavor1"],
        Flavor2: inputs["Flavor2"],
        Type: inputs["Type"],
        Course: inputs["Course"],
        Cuisine: inputs["Cuisine"],
        DishName: inputs["DishName"],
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

      if (mergedSlots.length > 0) {
        for (let i = 0; i < mergedSlots.length; i++) {
          if (mergedSlots[i].length < 2) {
            alert(
              "Each group must have at least 2 slots. Please fix group " +
                (i + 1)
            );
            return;
          }
        }
      }

      setSubmitting(true);
      const dish_recipe = {
        DishID: recipe["DishID"],
        SK: recipe["SK"],
        "Additional Instructions": inputs["AdditionalInstructions"].split(","),
        CookTime: inputs["CookTime"],
        // "Developer": "Nosh",
        // "ElecUnits": "-",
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
        // "Recipefile": state['Recipe']['Recipefile'],
        // "RecipeID": state['Recipe']['RecipeID'],
        Servings: inputs["Servings"],
        ServingSize: "",
        Version: inputs["Version"],
        CookMoreInstructions: {
          stove_heat: inputs["stove_heat"],
          stove_command: inputs["stove_command"],
        },
        Tag: "RECIPE",
        MergedSlots: mergedSlots,
      };

      finalRes["dish_info"] = dish_info;
      finalRes["dish_recipe"] = dish_recipe;
      // finalRes["dish_image"] = inputs["dish_image"];
      // finalRes["tray_image"] = inputs["tray_image"];
      // finalRes["recipe_file"] = inputs["recipe_file"];
      // finalRes["landscape_image"] = inputs["landscape_image"];
      // finalRes["portrait_image"] = inputs["portrait_image"];

      if (inputs["dish_image"] && inputs["dish_image"].trim() !== "") {
        finalRes["dish_image"] = inputs["dish_image"];
      }
      if (inputs["tray_image"] && inputs["tray_image"].trim() !== "") {
        finalRes["tray_image"] = inputs["tray_image"];
      }
      if (
        inputs["landscape_image"] &&
        inputs["landscape_image"].trim() !== ""
      ) {
        finalRes["landscape_image"] = inputs["landscape_image"];
      }
      if (inputs["portrait_image"] && inputs["portrait_image"].trim() !== "") {
        finalRes["portrait_image"] = inputs["portrait_image"];
      }
      if (inputs["recipe_file"] && inputs["recipe_file"].trim() !== "") {
        finalRes["recipe_file"] = inputs["recipe_file"];
      }

      finalRes["user"] = localStorage.getItem("user");

      console.log("finalSlots", finalSlots);
      console.log("finalRes", finalRes);
      console.log("mergedSlots", mergedSlots);
      console.log("recipefileee", inputs["recipe_file"]);
      console.log("landscapeimagee", inputs["landscape_image"]);
      console.log("portrait_imageeee", inputs["portrait_image"]);

      const response1 = await fetch(`${API_BASE_URL}/dish/recipe-dashboard`, {
        method: "PATCH",
        body: JSON.stringify(finalRes),
      });

      const response1Data = await response1.json();
      console.log("response1Data", response1Data);

      if (response1Data.message !== "Successfully submitted") {
        setSubmitting(false);
        console.error("❌ Backend response:", response1Data); // log full raw response

        throw new Error(
          (response1Data?.errors && response1Data.errors.length > 0
            ? response1Data.errors.join(", ")
            : null) ||
            response1Data?.message ||
            JSON.stringify(response1Data) || // fallback to full object
            "Unknown backend error"
        );
      }

      handleCategorySave();

      if (environment != "us") {
        const response2 = await fetch(`${API_BASE_URL}/dish-features`, {
          method: "PATCH",
          body: JSON.stringify(dishFeaturesData),
        });

        if (!response2.ok) {
          throw new Error("Failed to update dish features");
        }
      }

      setFormSuccess(`Dish Updated - ${dish_info["DishID"]}`);
      alert(`Dish Updated - ${dish_info["DishID"]} - ${dish_info["DishName"]}`);
      // ✅ NEW STEP: Ask user if they want to publish/unpublish/keep
      setPendingDishInfo(dish_info);
      setShowPublishModal(true);
    } catch (error) {
      console.error("❌ Error object:", error);

      if (error instanceof Error) {
        console.error("Message:", error.message || "(empty)");
        console.error("Stack:", error.stack);
      }

      alert("Error occurred \n" + error.message);

      updateSlots(slotsBackup);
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
    if (!file) {
      return; // stop here if no file selected
    }
    const filesize = file.size;

    if (name === "landscape_image" || name === "portrait_image") {
      if (filesize > 5 * 1024 * 1024) {
        window.alert("File size cannot be greater than 5mb");
        event.target.value = "";
        if (name === "landscape_image") {
          setPreviewLandscape(null);
        }
        if (name === "portrait_image") {
          setPreviewPortrait(null);
        }
        return;
      }

      // Check image dimensions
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

        // If dimensions are valid, process the file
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

      // Process other image types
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

  const handleAnalyzeRecipe = async () => {};

  const getAllCategories = async () => {
    const response = await fetch(`${API_BASE_URL}/dish-categories/all`);
    const data = await response.json();

    const initialCategories = data
      .filter((category) => category.AssociatedDishes.includes(info["DishID"]))
      .map((category) => category.CategoryId);

    setSelectedCategories(initialCategories);
    setExistingCategories(initialCategories);
    setCategories(data);
  };

  const getAllCuisines = async () => {
    const response = await fetch(
      `https://a5morsuyy6.execute-api.ap-south-1.amazonaws.com/dev/recipe-constants`
    );
    const data = await response.json();
    const cuisineData = data.find(
      (item) => item.constantName === "cuisineOptions"
    );
    setCuisines(cuisineData.data);
  };

  useEffect(() => {
    getAllCategories();
    getAllCuisines();
  }, []);

  const handleSeeCurrentRecipe = () => {
    console.log(
      `${API_BASE_URL_PRODUCTION}/presigned-url?bucket=${encodeURIComponent(
        S3_BUCKET
      )}&key=${encodeURIComponent(
        recipe["DishID"] + "/" + recipe["RecipeID"] + ".recipe"
      )}`
    );
    fetch(
      `${API_BASE_URL_PRODUCTION}/presigned-url?bucket=${encodeURIComponent(
        S3_BUCKET
      )}&key=${encodeURIComponent(
        recipe["DishID"] + "/" + recipe["RecipeID"] + ".recipe"
      )}`,
      {
        method: "GET",
        headers: { "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3" },
      }
    )
      .then((response) => response.json())
      .then((url) => {
        window.open(url, "_blank").focus();
      })
      .catch((err) => {
        console.log(err);
        window.alert("Error fetching recipe file");
      });
  };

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
          <div className="dish-id">{info["DishID"]}</div>
          <Input
            label="Dish Name"
            name="DishName"
            value={inputs["DishName"]}
            change={handleChange}
            // disabled
          />
          {formErrors.includes(
            "Dish name should not exceed 100 characters."
          ) && (
            <p style={{ color: "red", fontSize: "0.9rem" }}>
              Dish name should not exceed 100 characters.
            </p>
          )}
          {recipesData && recipesData.length > 1 && (
            <div style={{ marginBottom: "1rem" }}>
              <label>Choose Serving:</label>
              <select
                value={recipe?.Servings || ""}
                onChange={(e) => {
                  const selectedValue = Number(e.target.value);
                  const matched = recipesData.find(
                    (r) => Number(r.Servings) === selectedValue
                  );

                  console.log("Selected value:", selectedValue);
                  console.log("Matched recipe:", matched);

                  console.log("comingggggg");
                  setRecipe({ ...matched }); // spread as object
                }}
              >
                {recipesData.map((r, i) => (
                  <option key={i} value={r.Servings}>
                    Serving {r.Servings}
                  </option>
                ))}
              </select>
            </div>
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
            // disabled
          />

          <Input
            label="Prep Time"
            name="PrepTime"
            value={inputs["PrepTime"]}
            change={handleChange}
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
            disabled
          />

          <Input
            label="Creator"
            name="Creator"
            value={inputs["Creator"]}
            change={handleChange}
            disabled
          />

          <Input
            label="Oil"
            name="Oil"
            value={inputs["Oil"]}
            change={handleChange}
            // disabled
          />

          <Input
            label="Water"
            name="Water"
            value={inputs["Water"]}
            change={handleChange}
            // disabled
          />

          <div>
            <label>Course</label>
            <br />
            <select
              name="Course"
              value={inputs["Course"]}
              className="inputSelect"
              onChange={handleChange}
              required
              disabled={isDisabled}
            >
              {FormConst.courseOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Cuisine</label>
            <br />
            <select
              name="Cuisine"
              value={inputs["Cuisine"]}
              className="inputSelect"
              onChange={handleChange}
              required
              disabled={isDisabled}
            >
              {FormConst.cuisineOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Dish Type</label>
            <br />
            <select
              name="Type"
              value={inputs["Type"]}
              className="inputSelect"
              onChange={handleChange}
              required
              disabled={isDisabled}
            >
              {FormConst.dishTypeOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>

          {environment === "production" && (
            <div>
              <label>Dish Category</label>
              <br />
              <MultiSelectDropdown
                options={categories}
                selectedValues={selectedCategories}
                onChange={setSelectedCategories}
                idField="CategoryId"
                nameField="CategoryName"
              />
            </div>
          )}

          <div>
            <label>Consistency</label>
            <br />
            <select
              name="Consistency"
              value={inputs["Consistency"]}
              className="inputSelect"
              onChange={handleChange}
              required
              disabled={isDisabled}
            >
              {FormConst.consistencyOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>

          <div>
            <label>Main Ingredient</label>
            <br />
            <select
              name="MainIngredient"
              value={inputs["MainIngredient"]}
              className="inputSelect"
              onChange={handleChange}
              required
              disabled={isDisabled}
            >
              {FormConst.ingredientsFamilyOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>

          <div style={{ marginTop: "15px", marginBottom: "15px" }}>
            <label>Preparation Tags</label>
            <br />
            <br />
            {FormConst.preparationTags.map((tag) => {
              return (
                <label
                  key={tag}
                  style={{
                    display: "inline-block",
                    marginRight: "10px",
                  }}
                >
                  <input
                    type="checkbox"
                    name="PreparationTags"
                    value={tag}
                    checked={inputs["PreparationTags"]
                      ?.map((t) => t.toLowerCase())
                      .includes(tag.toLowerCase())}
                    onChange={handleChange}
                  />
                  {tag}
                </label>
              );
            })}

            {/* {!mainIngredientValid && touched && <div className="error-message">Please select a valid Main Ingredient.</div>} */}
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
              disabled={isDisabled}
            >
              {FormConst.categoryOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>

          <div>
            <label>Flavor 1</label>
            <br />
            <select
              name="Flavor1"
              value={inputs["Flavor1"]}
              className="inputSelect"
              onChange={handleChange}
              required
              disabled={isDisabled}
            >
              {FormConst.flavorOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>

          <div>
            <label>Flavor 2</label>
            <br />
            <select
              name="Flavor2"
              value={inputs["Flavor2"]}
              className="inputSelect"
              onChange={handleChange}
              required
              disabled={isDisabled}
            >
              {FormConst.flavorOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>

          {/* <div>
          <label>Servings</label><br/>
          <select
            name='Servings'
            value={inputs['Servings']}
            className='inputSelect'
            // required
            onChange={handleChange}
          >
            {FormConst.servingsOptions.map((name) => <option>{name}</option>)}
          </select>
        </div> */}

          <div>
            <label>Ingredients</label>
            <br />
            {/* {slots.length > 0 ? ( */}
            <IngredientsEdit slots={slots} updateSlots={updateSlots} />
            {/* ) : (
            <div>
              <Ingredients slots={[{ ...FormConst.ingredientObj }]} updateSlots={updateSlots} />
            </div>
          )} */}
          </div>

          <div>
            <label>Merge Slots</label>
            <SlotMerger
              slots={slots}
              onMergeChange={setMergedSlots}
              initialMergedSlots={mergedSlots}
            />
          </div>

          <div>
            <label>Allergens</label>
            <div className="allergens">
              {FormConst.allergensNames.map((name) => (
                <Allergen
                  key={name}
                  name={name}
                  onclick={() => handleAllergenBoxClick(name)}
                  selected={allergens.includes(name)}
                />
              ))}
            </div>
          </div>

          <div>
            <label>Spices</label>
            <div className="spices">
              {Object.keys(FormConst.initialSpices).map((name, i) => (
                <Spice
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
                onchange={handleFileSelect}
              />
              {inputs["tray_image"] && <img src={previewTray} alt="tray" />}
            </div>

            <div className="image-preview">
              <FileInput
                name="dish_image"
                label="Dish Image"
                onchange={handleFileSelect}
              />
              {inputs["dish_image"] && <img src={previewDish} alt="dish" />}
            </div>

            {!isDisabled && (
              <div className="recipe-file-preview">
                <FileInput
                  name="recipe_file"
                  label="Recipe File"
                  onchange={handleFileSelect}
                />
              </div>
            )}

            <button
              type="button"
              className="see-current-recipe"
              onClick={handleSeeCurrentRecipe}
            >
              See Current Recipe
            </button>

            <div className="image-preview">
              <FileInput
                name="landscape_image"
                label="Landscape Image"
                onchange={handleFileSelect}
              />
              {previewLandscape && (
                <img src={previewLandscape} alt="No Image" />
              )}
            </div>

            <div className="image-preview">
              <FileInput
                name="portrait_image"
                label="Portrait Image"
                onchange={handleFileSelect}
              />
              {previewPortrait && <img src={previewPortrait} alt="No Image" />}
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
                  disabled={isDisabled}
                  // defaultValue={4}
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
                  disabled={isDisabled}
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
            {/* <input type='button' className='reset-btn' value='Reset' onClick={handleReset} /> */}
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

export default EditRecipe;
