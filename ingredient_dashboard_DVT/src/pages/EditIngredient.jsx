import React, { useState, useEffect } from "react";
import "./EditIngredient.css";
import ImageBlock from "../components/ImageBlock";
import AWS from "aws-sdk";

const S3_BUCKET = "ingredient-assets";
const REGION = "ap-south-1";

AWS.config.update({
  accessKeyId: "",
  secretAccessKey: "",
});

const myBucket = new AWS.S3({
  params: { Bucket: S3_BUCKET },
  region: REGION,
});

function EditIngredient() {
  const [ingredient, setIngredient] = useState({
    id: "",
    name: "",
    brand: "",
    caloriesPerGram: "",
    clove: "",
    cube: "",
    cup: "",
    displayUnit: "grams",
    factor: "",
    grams: "",
    GSISK: "",
    ingredientType: "",
    ml: "",
    shoppingUnit: "grams",
    tbsp: "",
    tsp: "",
    unit: "",
    yieldPercentage: "100%",
    pinch: "",
    handful: "",
    cupPrecision: "",
    tbspPrecision: "",
    tspPrecision: "",
    unitPrecision: "",
    alternateNames: {},
    chopping_styles: [],
  });

  const choppingStyles = [
    "none",
    "chopped",
    "dice(cube)",
    "large dice(cube)",
    "small dice",
    "whole",
    "coarse",
    "grated",
    "batons (french fries cut)",
    "fine chopped",
    "powder",
    "soaked",
    "boiled",
    "dry",
    "chopped & roasted",
    "paste",
    "thin sliced",
    "slit/split",
    "halves",
    "cube",
    "dice",
    "frozen",
    "shredds",
    "thick sliced",
    "puree",
    "julienne(match sticks)",
    "semi rounds",
    "diagonals",
    "florets",
    "small florets",
    "broken",
    "curry cut",
    "quartered",
    "dice (cube)",
    "crushed",
    "wedges",
    "crumbled",
    "coarsely ground",
    "fine chopped (masala grinder)",
  ];

  const [IdDontExistsError, setIdDontExistsError] = useState(true);
  const [firstTime, setfirstTime] = useState(true);
  const [idCheckCompleted, setIdCheckCompleted] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [imageBlocks, setImageBlocks] = useState([
    { id: 1, image: null, selectedStyle: "Select Style" },
  ]);
  const [icon, setIcon] = useState(null);

  // const resetForm = () => {
  //     setIngredient({
  //         id: '',
  //     });
  //     setIdDontExistsError(true);
  //     setShowSuccessMessage(false);
  //     setfirstTime(true);
  //     setIdCheckCompleted(false);
  // };

  const [languageValues, setLanguageValues] = useState({
    hindi: "",
    assamese: "",
    punjabi: "",
    gujarati: "",
    tamil: "",
    malayalam: "",
    kannada: "",
    telugu: "",
    konkani: "",
    marathi: "",
  });
  const [brandError, setBrandError] = useState("");

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // if (name === "shoppingUnit" && parseFloat(value) > 1.00) {
    //     window.alert("The value of the corresponding shopping unit can't be greater than 1");
    // }
    // else
    setIngredient((prevIngredient) => ({
      ...prevIngredient,
      [name]: value,
    }));

    if (name === "brand") {
      if (value.length === 50) {
        setBrandError("Brand cannot exceed 50 characters.");
      } else if (!value.trim()) {
        setBrandError("Please enter a brand.");
      } else {
        setBrandError("");
      }
    }
  };

const handleCheckboxChange = (value) => {
  setIngredient((prev) => {
    let updated = [...prev.chopping_styles];

    if (value === "none") {
      // toggle none
      if (updated.includes("none")) {
        updated = []; // uncheck none -> clear all
      } else {
        updated = ["none"]; // only none allowed
      }
    } else {
      if (updated.includes(value)) {
        updated = updated.filter((s) => s !== value); // uncheck
      } else {
        updated = [...updated.filter((s) => s !== "none"), value]; // add new, remove none
      }
    }

    return { ...prev, chopping_styles: updated };
  });
};


  const handleCheckId = async () => {
    try {
      // const queryParams = new URLSearchParams({ id: ingredient.id });
      const response = await fetch(
        `https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev/ingredient/?id=${ingredient.id}`,
        {
          method: "GET",
          headers: { "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3" },
        }
      );
      const data = await response.json();
      console.log(data);

      if (data.Message === "Not Found" || typeof data == "undefined") {
        console.log("does not exist");
        setIdDontExistsError(true);
        setfirstTime(false);
      } else {
        setIngredient((prev) => ({
          ...prev,
          ...data,
          chopping_styles: Array.isArray(data.chopping_styles)
            ? data.chopping_styles
            : [], // fallback if null/undefined
        }));

        const updatedLanguageValues = { ...languageValues };
        for (const [key, value] of Object.entries(data.alternateNames)) {
          if (
            value !== null &&
            value !== undefined &&
            key in updatedLanguageValues
          ) {
            updatedLanguageValues[key] = value;
          }
        }
        setLanguageValues(updatedLanguageValues);

        setIdDontExistsError(false);
        setShowSuccessMessage(true);
        setTimeout(() => {
          setShowSuccessMessage(false);
        }, 2000);
        setIdCheckCompleted(true);

        let firstTime = true;
        if (data.prepStyleImages && data.prepStyleImages.length > 0) {
          data.prepStyleImages.forEach((prepStyle, index) => {
            const imageKey = `${data.id}/${prepStyle}.jpeg`;
            const imageUrl = myBucket.getSignedUrl("getObject", {
              Key: imageKey,
            });
            console.log(imageUrl);
            fetch(imageUrl)
              .then((response) => {
                if (!response.ok) {
                  throw new Error("Failed to fetch image");
                }
                return response.blob();
              })
              .then((blob) => {
                const reader = new FileReader();
                reader.readAsDataURL(blob);
                reader.onloadend = () => {
                  const imageDataUrl = reader.result;
                  if (imageBlocks.length === 1 && firstTime) {
                    setImageBlocks([
                      { id: 0, image: imageDataUrl, selectedStyle: prepStyle },
                    ]);
                    firstTime = false;
                  } else {
                    setImageBlocks((prevBlocks) => [
                      ...prevBlocks,
                      {
                        id: prevBlocks.length + 1,
                        image: imageDataUrl,
                        selectedStyle: prepStyle,
                      },
                    ]);
                  }
                };
              })
              .catch((error) => {
                console.error(`Error fetching image for ${prepStyle}:`, error);
              });
          });
        } else {
          console.error("prepStyleImages is not present in data");
        }

        const iconKey = `${data.id}/icon.png`;
        const iconUrl = myBucket.getSignedUrl("getObject", { Key: iconKey });
        console.log(iconUrl);
        fetch(iconUrl)
          .then((response) => {
            if (!response.ok) {
              console.log(response);
              throw new Error("Failed to fetch icon");
            }
            return response.blob();
          })
          .then((blob) => {
            const reader = new FileReader();
            reader.readAsDataURL(blob);
            reader.onloadend = () => {
              const iconDataUrl = reader.result;
              setIcon(iconDataUrl);
            };
          })
          .catch((error) => {
            console.error("Error fetching or processing icon:", error);
          });
      }
    } catch (error) {
      console.error("Error checking ID:", error);
    }
  };

  const handleSaveChanges = async () => {
    console.log(ingredient)
    const isValidPercentage = (percentage) => {
      const percentageRegex = /^(100(\.0{1,2})?|\d{1,2}(\.\d{1,2})?)%$/;
      return percentageRegex.test(percentage);
    };

    try {
      if (
        isNaN(parseFloat(ingredient["yieldPercentage"])) ||
        ingredient["yieldPercentage"].trim() === "" ||
        ingredient["yieldPercentage"].trim() === "NaN%"
      )
        window.alert("The value of Yield Percentage should not be empty");
      else if (!isValidPercentage(ingredient["yieldPercentage"]))
        window.alert("Invalid Yield Percentage");
      else if (parseFloat(ingredient[ingredient["shoppingUnit"]]) > 1.0)
        window.alert(
          "The value of corresponding shopping unit cant be greater than 1"
        );
      else if (
        isNaN(parseFloat(ingredient["factor"])) ||
        ingredient["factor"].trim() === ""
      )
        window.alert("The value of Factor should not be empty");
      else if (ingredient["caloriesPerGram"].trim() === "")
        window.alert("Please fill Calories per gram");
      else if (ingredient["ingredientType"].trim() === "")
        window.alert("Please fill ingredient type");
      else {
        console.log("submiting");
        console.log(imageBlocks);
        const completeImageBlocks = [];
        for (const block of imageBlocks) {
          if (!block.image && block.selectedStyle === "Select Style") {
            continue;
          }

          if (!block.image) {
            window.alert(
              `Image missing for block with style ${block.selectedStyle}`
            );
            return;
          }

          if (block.selectedStyle === "Select Style") {
            window.alert("Error: Preparation style missing");
            return;
          }
          completeImageBlocks.push(block);
        }

        ingredient.alternateNames = languageValues;
if (ingredient.chopping_styles.length === 0) {
  ingredient.chopping_styles = ["none"];
}        ingredient["prepStyleImages"] = completeImageBlocks.map(
          (block) => block.selectedStyle
        );

        if (window.confirm("Please click OK to continue")) {
          fetch(
            "https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev/ingredient",
            {
              method: "PATCH",
              body: JSON.stringify(ingredient),
              headers: {
                "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
              },
            }
          )
            .then(function (res) {
              return res.json();
            })
            .then(function (data) {
              console.log(data ? JSON.stringify(data) : {});
              alert(data["Message"]);
              // if(data["Message"] === "SUCCESS")
              //     resetForm();
            });

          if (icon) {
            fetch(icon)
              .then((response) => response.blob())
              .then((blob) => {
                const reader = new FileReader();
                const iconKey = `${ingredient.id}/icon.png`;
                reader.readAsArrayBuffer(blob); // Read the blob as array buffer
                reader.onloadend = () => {
                  const buffer = reader.result;

                  console.log(buffer);
                  // Prepare parameters for S3 upload
                  const iconParams = {
                    Body: buffer,
                    Key: iconKey,
                    ContentType: "image/png", // Assuming your icon is PNG format
                  };

                  // Upload icon to S3
                  myBucket.upload(iconParams, (err, data) => {
                    if (err) {
                      console.error("Error uploading icon to S3:", err);
                    } else {
                      console.log("Icon uploaded to S3:", data.Location);
                      // Update ingredient object with icon key if needed
                      // ingredient.iconKey = iconKey;
                    }
                  });
                };
              })
              .catch((error) => {
                console.error("Error fetching icon:", error);
              });
          }
        }
        console.log(completeImageBlocks);
        for (const block of completeImageBlocks) {
          console.log("Inside image loop");
          const imageKey = `${ingredient.id}/${block.selectedStyle}.jpeg`;

          fetch(block.image)
            .then((response) => response.blob())
            .then((blob) => {
              // Convert blob to base64
              const reader = new FileReader();
              reader.readAsArrayBuffer(blob); // Read the blob as array buffer
              reader.onloadend = () => {
                const buffer = reader.result;
                const params = {
                  Body: buffer,
                  Key: imageKey,
                  ContentType: "image/jpeg",
                };

                myBucket.putObject(params, (err, data) => {
                  if (err) {
                    console.error("Error uploading file:", err);
                  } else {
                    console.log(`File uploaded successfully.`);
                    // if (!ingredient.prepStyles) {
                    //     ingredient.prepStyles = [];
                    // }
                    // ingredient.prepStyles.push(block.selectedStyle);
                  }
                });
              };
            })
            .catch((error) => {
              console.error("Error fetching image:", error);
            });
        }
        console.log("Completed");
        // window.alert("Submitted!");
      }
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const calculateFactor = (
    disp_unit,
    shop_unit,
    grams,
    cup,
    cube,
    clove,
    ml,
    tbsp,
    tsp,
    unit
  ) => {
    const ingredient_obj = { grams, cup, cube, clove, ml, tbsp, tsp, unit };
    let calculatedFactor = "1.00";

    console.log(ingredient_obj);

    if (disp_unit === shop_unit) calculatedFactor = "1.00";
    else
      calculatedFactor = (
        parseFloat(ingredient_obj[disp_unit]) /
        parseFloat(ingredient_obj[shop_unit])
      ).toFixed(2);

    setIngredient((prevIngredient) => ({
      ...prevIngredient,
      factor: calculatedFactor.toString(),
    }));
  };

  const [yieldError, setYieldError] = useState(false);
  const fillYield = (
    shop_unit,
    grams,
    cup,
    cube,
    clove,
    ml,
    tbsp,
    tsp,
    unit
  ) => {
    const ingredient_obj = { grams, cup, cube, clove, ml, tbsp, tsp, unit };
    if (parseFloat(ingredient_obj[shop_unit]) > 1.0) {
      window.alert(
        "The value of corresponding shopping unit cant be greater than 1"
      );
      setYieldError(true);
    } else {
      setIngredient((prevIngredient) => ({
        ...prevIngredient,
        "Yield %":
          (parseFloat(ingredient_obj[shop_unit]) * 100).toFixed(2) + "%",
      }));
      setYieldError(false);
    }
  };

  useEffect(() => {
    console.log("imageBlocks", imageBlocks);
  }, [imageBlocks]);

  const handleStyleChange = (blockId, style) => {
    setImageBlocks((prevBlocks) =>
      prevBlocks.map((block) =>
        block.id === blockId ? { ...block, selectedStyle: style } : block
      )
    );
  };

  const handleImageUpload = (blockId, imageUrl) => {
    setImageBlocks((prevBlocks) =>
      prevBlocks.map((block) =>
        block.id === blockId ? { ...block, image: imageUrl } : block
      )
    );
  };

  const handleAddImageBlock = () => {
    const newId =
      imageBlocks.length > 0 ? imageBlocks[imageBlocks.length - 1].id + 1 : 1;
    const newImageBlock = {
      id: newId,
      image: null,
      selectedStyle: "Select Style",
    };
    setImageBlocks((prevBlocks) => [...prevBlocks, newImageBlock]);
  };

  const handleDeleteImageBlock = (blockId) => {
    setImageBlocks((prevBlocks) => {
      if (prevBlocks.length === 1) {
        // Update the image of the remaining block to an empty string
        return [{ id: 1, image: null, selectedStyle: "Select Style" }];
      } else {
        return prevBlocks.filter((block) => block.id !== blockId);
      }
    });
  };

  const handleIconChange = (event) => {
    const file = event.target.files[0];
    setIcon(URL.createObjectURL(file));
  };

  const handleValueChange = (lang, value) => {
    setLanguageValues((prevValues) => ({
      ...prevValues,
      [lang]: value,
    }));
  };

  return (
    <div className="container my-2">
      <h1 className="edit_ingredient">Edit Ingredient</h1>
      <div className="row justify-content-center">
        <div className="col-md-7">
          <form className="w-100">
            <label htmlFor="id" className="form-label">
              ID
            </label>
            <div className="d-flex col-md-6 mb-3" role="search">
              <input
                type="text"
                className="form-control"
                id="id"
                name="id"
                value={ingredient.id}
                onChange={handleInputChange}
                required={true}
                disabled={idCheckCompleted}
                placeholder="Enter Ingredient ID to edit"
              />
              <button
                type="button"
                className="btn btn-success ms-3 text-nowrap"
                onClick={handleCheckId}
                disabled={idCheckCompleted}
              >
                Check ID
              </button>
            </div>
            {IdDontExistsError && !firstTime && (
              <div className="alert alert-danger" role="alert">
                Ingredient with this ID don't exist. Please check again.
              </div>
            )}
            {showSuccessMessage && (
              <div className="alert alert-success" role="success">
                ID check successful
              </div>
            )}

            {!IdDontExistsError && (
              <>
                <div className="row single-field-row">
                  <div>
                    <label htmlFor="name" className="form-label">
                      Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="name"
                      name="name"
                      value={ingredient.name}
                      onChange={handleInputChange}
                      required={true}
                      disabled={idCheckCompleted}
                    />
                  </div>
                </div>

                <div className="row single-field-row">
                  <div>
                    <label htmlFor="GSISK" className="form-label">
                      GSISK
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="GSISK"
                      name="GSISK"
                      value={ingredient.GSISK}
                      onChange={handleInputChange}
                      disabled={idCheckCompleted}
                    />
                  </div>
                </div>

                <div className="row single-field-row">
                  <div>
                    <label htmlFor="brand" className="form-label">
                      Brand
                    </label>
                    <input
                      type="text"
                      className="form-control input"
                      id="brand"
                      name="brand"
                      maxLength={50}
                      value={ingredient.brand}
                      onChange={handleInputChange}
                    />
                    {brandError && (
                      <div
                        className="alert alert-danger col-md-11"
                        role="alert"
                      >
                        {brandError}
                      </div>
                    )}
                  </div>
                </div>

                <div className="row single-field-row">
                  <div>
                    <label htmlFor="caloriesPerGram" className="form-label">
                      Calories per Gram
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="caloriesPerGram"
                      name="caloriesPerGram"
                      value={ingredient["caloriesPerGram"]}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
                <div className="mb-4">
                  <label htmlFor="choppingStyle" className="form-label">
                    Chopping Styles
                  </label>
                  <div className="checkbox-group d-flex flex-wrap gap-3">
                    {choppingStyles.map((style, index) => (
                      <div key={index} className="form-check me-3">
                        <input
                          type="checkbox"
                          id={`choppingStyle-${index}`}
                          className="form-check-input"
                          value={style}
                          checked={ingredient.chopping_styles.some(
                            (s) =>
                              s.toLowerCase().trim() ===
                              style.toLowerCase().trim()
                          )}
                          onChange={() => handleCheckboxChange(style)}
                        />
                        <label
                          htmlFor={`choppingStyle-${index}`}
                          className="form-check-label"
                        >
                          {style}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="row single-field-row">
                  <div>
                    <label htmlFor="ingredientType" className="form-label">
                      Ingredient Type
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="ingredientType"
                      name="ingredientType"
                      value={ingredient["ingredientType"]}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="row double-field-row">
                  <div className="col">
                    <label htmlFor="displayUnit" className="form-label">
                      Display Unit
                    </label>
                    <select
                      className="form-select"
                      id="displayUnit"
                      name="displayUnit"
                      value={ingredient["displayUnit"]}
                      onChange={(e) => {
                        handleInputChange(e);
                        calculateFactor(
                          e.target.value,
                          ingredient["shoppingUnit"],
                          ingredient["grams"],
                          ingredient["cup"],
                          ingredient["cube"],
                          ingredient["clove"],
                          ingredient["ml"],
                          ingredient["tbsp"],
                          ingredient["tsp"],
                          ingredient["unit"]
                        );
                      }}
                    >
                      <option value="grams">grams</option>
                      <option value="ml">ml</option>
                      <option value="tbsp">tbsp</option>
                      <option value="tsp">tsp</option>
                      <option value="cup">cup</option>
                      <option value="unit">unit</option>
                      <option value="cube">cube</option>
                      <option value="clove">clove</option>
                    </select>
                  </div>

                  <div className="col">
                    <label htmlFor="shoppingUnit" className="form-label">
                      Shopping Unit
                    </label>
                    <select
                      className="form-select"
                      id="shoppingUnit"
                      name="shoppingUnit"
                      value={ingredient["shoppingUnit"]}
                      onChange={(e) => {
                        calculateFactor(
                          ingredient["displayUnit"],
                          e.target.value,
                          ingredient["grams"],
                          ingredient["cup"],
                          ingredient["cube"],
                          ingredient["clove"],
                          ingredient["ml"],
                          ingredient["tbsp"],
                          ingredient["tsp"],
                          ingredient["unit"]
                        );
                        // fillYield(e.target.value, ingredient['grams'], ingredient['cup'],
                        //         ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                        handleInputChange(e);
                      }}
                    >
                      <option value="grams">grams</option>
                      <option value="ml">ml</option>
                      <option value="unit">unit</option>
                      <option value="cube">cube</option>
                      <option value="clove">clove</option>
                    </select>
                  </div>
                </div>

                <div className="row double-field-row">
                  <div className="col">
                    <label htmlFor="grams" className="form-label">
                      Grams
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="grams"
                      name="grams"
                      value={ingredient.grams}
                      onChange={(e) => {
                        handleInputChange(e);
                        calculateFactor(
                          ingredient["displayUnit"],
                          ingredient["shoppingUnit"],
                          e.target.value,
                          ingredient["cup"],
                          ingredient["cube"],
                          ingredient["clove"],
                          ingredient["ml"],
                          ingredient["tbsp"],
                          ingredient["tsp"],
                          ingredient["unit"]
                        );
                        // fillYield(ingredient['shoppingUnit'], e.target.value,  ingredient['cup'],
                        //                 ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                      }}
                    />
                  </div>

                  <div className="col">
                    <label htmlFor="unit" className="form-label">
                      Unit
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="unit"
                      name="unit"
                      value={ingredient.unit}
                      onChange={(e) => {
                        handleInputChange(e);
                        calculateFactor(
                          ingredient["displayUnit"],
                          ingredient["shoppingUnit"],
                          ingredient["grams"],
                          ingredient["cup"],
                          ingredient["cube"],
                          ingredient["clove"],
                          ingredient["ml"],
                          ingredient["tbsp"],
                          ingredient["tsp"],
                          e.target.value
                        );
                        // fillYield(ingredient['shoppingUnit'], ingredient['grams'], ingredient['cup'],
                        //             ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], e.target.value);
                      }}
                    />
                  </div>
                </div>

                <div className="row double-field-row">
                  <div className="col">
                    <label htmlFor="clove" className="form-label">
                      Clove
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="clove"
                      name="clove"
                      value={ingredient.clove}
                      onChange={(e) => {
                        handleInputChange(e);
                        calculateFactor(
                          ingredient["displayUnit"],
                          ingredient["shoppingUnit"],
                          ingredient["grams"],
                          ingredient["cup"],
                          ingredient["cube"],
                          e.target.value,
                          ingredient["ml"],
                          ingredient["tbsp"],
                          ingredient["tsp"],
                          ingredient["unit"]
                        );
                        // fillYield(ingredient['shoppingUnit'], ingredient['grams'],  ingredient['cup'],
                        //                 ingredient['cube'], e.target.value, ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                      }}
                    />
                  </div>

                  <div className="col">
                    <label htmlFor="cube" className="form-label">
                      Cube
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="cube"
                      name="cube"
                      value={ingredient.cube}
                      onChange={(e) => {
                        handleInputChange(e);
                        calculateFactor(
                          ingredient["displayUnit"],
                          ingredient["shoppingUnit"],
                          ingredient["grams"],
                          ingredient["cup"],
                          e.target.value,
                          ingredient["clove"],
                          ingredient["ml"],
                          ingredient["tbsp"],
                          ingredient["tsp"],
                          ingredient["unit"]
                        );
                        // fillYield(ingredient['shoppingUnit'], ingredient['grams'],  ingredient['cup'],
                        //                 e.target.value, ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                      }}
                    />
                  </div>
                </div>

                <div className="row double-field-row">
                  <div className="col">
                    <label htmlFor="cup" className="form-label">
                      Cup
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="cup"
                      name="cup"
                      value={ingredient.cup}
                      onChange={(e) => {
                        handleInputChange(e);
                        calculateFactor(
                          ingredient["displayUnit"],
                          ingredient["shoppingUnit"],
                          ingredient["grams"],
                          e.target.value,

                          ingredient["cube"],
                          ingredient["clove"],
                          ingredient["ml"],
                          ingredient["tbsp"],
                          ingredient["tsp"],
                          ingredient["unit"]
                        );
                      }}
                    />
                  </div>

                  <div className="col">
                    <label htmlFor="ml" className="form-label">
                      Milliliters
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="ml"
                      name="ml"
                      value={ingredient.ml}
                      onChange={(e) => {
                        handleInputChange(e);
                        calculateFactor(
                          ingredient["displayUnit"],
                          ingredient["shoppingUnit"],
                          ingredient["grams"],
                          ingredient["cup"],
                          ingredient["cube"],
                          ingredient["clove"],
                          e.target.value,
                          ingredient["tbsp"],
                          ingredient["tsp"],
                          ingredient["unit"]
                        );
                        // fillYield(ingredient['shoppingUnit'], ingredient['grams'], ingredient['cup'],
                        //                 ingredient['cube'], ingredient['clove'], e.target.value, ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                      }}
                    />
                  </div>
                </div>

                <div className="row double-field-row">
                  <div className="col">
                    <label htmlFor="tbsp" className="form-label">
                      Tablespoons
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="tbsp"
                      name="tbsp"
                      value={ingredient.tbsp}
                      onChange={(e) => {
                        handleInputChange(e);
                        calculateFactor(
                          ingredient["displayUnit"],
                          ingredient["shoppingUnit"],
                          ingredient["grams"],
                          ingredient["cup"],
                          ingredient["cube"],
                          ingredient["clove"],
                          ingredient["ml"],
                          e.target.value,
                          ingredient["tsp"],
                          ingredient["unit"]
                        );
                      }}
                    />
                  </div>

                  <div className="col">
                    <label htmlFor="tsp" className="form-label">
                      Teaspoons
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="tsp"
                      name="tsp"
                      value={ingredient.tsp}
                      onChange={(e) => {
                        handleInputChange(e);
                        calculateFactor(
                          ingredient["displayUnit"],
                          ingredient["shoppingUnit"],
                          ingredient["grams"],
                          ingredient["cup"],
                          ingredient["cube"],
                          ingredient["clove"],
                          ingredient["ml"],
                          ingredient["tbsp"],
                          e.target.value,
                          ingredient["unit"]
                        );
                      }}
                    />
                  </div>
                </div>

                <div className="row double-field-row">
                  <div className="col">
                    <label htmlFor="factor" className="form-label">
                      Factor
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="factor"
                      name="factor"
                      value={ingredient.factor}
                      disabled={true}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div
                    className="col"
                    style={{ borderColor: yieldError ? "red" : "initial" }}
                  >
                    <label htmlFor="yieldPercentage" className="form-label">
                      Yield Percentage
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="YieldPercentage"
                      name="yieldPercentage"
                      value={
                        yieldError ? "NaN%" : ingredient["yieldPercentage"]
                      }
                      onChange={(e) => {
                        handleInputChange(e);
                      }}
                    />
                  </div>
                </div>

                <div className="row double-field-row">
                  <div className="col">
                    <label htmlFor="pinch" className="form-label">
                      Pinch
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="pinch"
                      name="pinch"
                      value={ingredient.pinch}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="col">
                    <label htmlFor="handful" className="form-label">
                      Handful
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="handful"
                      name="handful"
                      value={ingredient.handful}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="row double-field-row">
                  <div className="col">
                    <label htmlFor="cupPrecision" className="form-label">
                      Cup Precision
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="cupPrecision"
                      name="cupPrecision"
                      value={ingredient.cupPrecision}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="col">
                    <label htmlFor="tbspPrecision" className="form-label">
                      Tbsp Precision
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="tbspPrecision"
                      name="tbspPrecision"
                      value={ingredient.tbspPrecision}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="row double-field-row">
                  <div className="col">
                    <label htmlFor="tspPrecision" className="form-label">
                      Tsp Precision
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="tspPrecision"
                      name="tspPrecision"
                      value={ingredient.tspPrecision}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="col">
                    <label htmlFor="unitPrecision" className="form-label">
                      Unit Precision
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="form-control"
                      id="unitPrecision"
                      name="unitPrecision"
                      value={ingredient.unitPrecision}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="row icon-block">
                  <label htmlFor="Icon" className="form-label col-md-4">
                    Icon
                  </label>
                  <div className="col-md-10  d-flex ">
                    <input
                      type="file"
                      accept="image/*"
                      className="form-control-file"
                      id="Icon"
                      onChange={handleIconChange}
                    />
                    {icon && (
                      <div className="icon mt-2">
                        <img src={icon} alt="icon" />
                      </div>
                    )}
                  </div>
                </div>

                <label htmlFor="ImageBlocks" className="form-label">
                  Preparation Images
                </label>
                {imageBlocks &&
                  imageBlocks.map((block) => (
                    <div key={block.id}>
                      <ImageBlock
                        id={block.id}
                        style={block.selectedStyle}
                        image={block.image}
                        onStyleChange={handleStyleChange}
                        onImageUpload={handleImageUpload}
                        onAdd={handleAddImageBlock}
                        onDelete={handleDeleteImageBlock}
                        usedStyles={imageBlocks.map(
                          (block) => block.selectedStyle
                        )}
                      />
                    </div>
                  ))}

                <div className="languages-block">
                  <label htmlFor="alternateNames" className="form-label">
                    Alternate Names
                  </label>
                  <table className="table">
                    <tbody>
                      {Object.entries(languageValues).map(([lang, value]) => (
                        <tr key={lang}>
                          <td>
                            {lang.charAt(0).toUpperCase() + lang.slice(1)}
                          </td>
                          <td>
                            <input
                              type="text"
                              value={value}
                              onChange={(e) =>
                                handleValueChange(lang, e.target.value)
                              }
                              className="form-control"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ textAlign: "center" }}>
                  <button
                    type="button"
                    className="btn btn-success"
                    onClick={handleSaveChanges}
                  >
                    Save Changes
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

export default EditIngredient;
