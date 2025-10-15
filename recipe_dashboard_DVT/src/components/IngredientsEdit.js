import React, { useState, useEffect } from "react";
import * as FormConst from "../data/FormConst";
import "../App.css";
import { API_BASE_URL_PRODUCTION, IS_ADMIN } from "../data/constants";

const THROTTLE_DELAY = 500;
let searchResults = [{}];
const isDisabled = !IS_ADMIN;

const IngredientsEdit = ({ slots, updateSlots }) => {
  const [ingredientChoppingMap, setIngredientChoppingMap] = useState({});
  useEffect(() => {
    console.log("slots", slots);
    if (!slots || slots.length === 0 || !slots.some((s) => s["Ingredient"]))
      return;
    const fetchChoppingStyles = async () => {
      const map = {};

      for (const slot of slots) {
        //console.log("ingredientName", slots["Ingredient"]);
        const ingredientName = slot["Ingredient"].toLowerCase();
        console.log("ingre", ingredientName);
        if (!ingredientName || map[ingredientName]) continue;

        try {
          const res = await fetch(
            `https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev/search-ingredient?name=${ingredientName}`,
            {
              headers: {
                "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3", // replace with your key
              },
            }
          );

          console.log("res.data", res.data);
          const data = await res.json();
          console.log("data", data);
          const styles = data[0]?.chopping_styles || [];
          map[ingredientName] = styles;
        } catch (err) {
          console.error(`Failed to fetch for ${ingredientName}`, err);
          map[ingredientName] = []; // fallback to empty
        }
      }
      //console.log("mappppp", map);
      setIngredientChoppingMap(map);
    };

    fetchChoppingStyles();
  }, [slots]);

  const handleChange = (index, event) => {
    const { name, value } = event.target;
    updateSlots((prev) => {
      prev[index][name] = value;
      if (name === "Unit") {
        const unitValue = parseFloat(searchResults[index][value]);
        const shoppingUnitValue = parseFloat(
          searchResults[index][prev[index]["Shopping unit"].toLowerCase()]
        );
        prev[index]["Factor"] = unitValue / shoppingUnitValue;
        prev[index]["Factor"] = prev[index]["Factor"].toFixed(2);
      } else if (name === "Shopping unit") {
        prev[index]["Factor"] =
          parseFloat(searchResults[index][prev[index]["Unit"]]) /
          parseFloat(searchResults[index][value]);
        prev[index]["Factor"] = prev[index]["Factor"].toFixed(2);
      }

      if (isNaN(prev[index]["Factor"])) {
        console.log(`Factor is NaN for ${prev[index]["Ingredient"]}`);
      }

      // if (name === "prepStyle") {
      //   prev[index]["prepStyle"] = value;
      // }
      //   setFormErrors((prevErrors) => [...prevErrors, `Factor is NaN at slot ${index}`]);
      // }
      // else {
      //   setErrors((prevErrors) => prevErrors.filter((error) => !error.includes(`slot ${index}`)));
      //   prev[index]["Factor"] = factorValue.toFixed(2);
      // }

      return [...prev];
    });
  };

  const handleRemove = (index) => {
    updateSlots((prev) => {
      if (prev.length > 1) return prev.filter((val, i) => i !== index);
      return [...prev];
    });
    setSuggestions((prev) => prev.filter((val, i) => i !== index));
    searchResults = searchResults.filter((val, i) => i !== index);
  };

  const handleAdd = (index) => {
    const currentSlot = slots[index]?.Slot;
    console.log("currentslot", currentSlot);
    if (!currentSlot) {
      alert("Please select a slot before adding.");
      return;
    }
    const slotCount = slots.filter((s) => s.Slot === currentSlot).length;
    console.log("slotcount", slotCount);
    if (slotCount >= 30) {
      alert(`Slot ${currentSlot} already has 30 ingredients.`);
      return;
    }
    setSuggestions((prev) => [...prev, []]);
    searchResults.push({});
    updateSlots((prev) => {
      prev.splice(index, 0, { ...FormConst.ingredientObj });
      return [...prev];
    });
  };

  const handleMarkOptional = (index) => {
    updateSlots((prev) => {
      const updatedPrev = [...prev];
      if (!updatedPrev[index].hasOwnProperty("optional")) {
        updatedPrev[index].optional = true;
      } else {
        updatedPrev[index].optional = !updatedPrev[index].optional;
      }
      if (updatedPrev[index].hasOwnProperty("marinationIngredient")) {
        updatedPrev[index].marinationIngredient = false;
      }
      if (updatedPrev[index].hasOwnProperty("marinated")) {
        updatedPrev[index].marinated = false;
      }
      console.log(updatedPrev);
      return updatedPrev;
    });
  };

  const handleMarinationIngredient = (index) => {
    updateSlots((prev) => {
      const updatedPrev = [...prev];
      if (!updatedPrev[index].hasOwnProperty("marinationIngredient")) {
        updatedPrev[index].marinationIngredient = true;
      } else {
        updatedPrev[index].marinationIngredient =
          !updatedPrev[index].marinationIngredient;
      }
      if (updatedPrev[index].hasOwnProperty("optional")) {
        updatedPrev[index].optional = false;
      }
      if (updatedPrev[index].hasOwnProperty("marinated")) {
        updatedPrev[index].marinated = false;
      }
      console.log(updatedPrev);
      return updatedPrev;
    });
  };

  const handleMarinated = (index) => {
    updateSlots((prev) => {
      const updatedPrev = [...prev];
      if (!updatedPrev[index].hasOwnProperty("marinated")) {
        updatedPrev[index].marinated = true;
      } else {
        updatedPrev[index].marinated = !updatedPrev[index].marinated;
      }
      if (updatedPrev[index].hasOwnProperty("optional")) {
        updatedPrev[index].optional = false;
      }
      if (updatedPrev[index].hasOwnProperty("marinationIngredient")) {
        updatedPrev[index].marinationIngredient = false;
      }
      console.log(updatedPrev);
      return updatedPrev;
    });
  };

  const handleHighlightInstruction = (index) => {
    updateSlots((prev) => {
      const updatedPrev = [...prev];
      if (!updatedPrev[index].hasOwnProperty("highlightInstruction")) {
        updatedPrev[index].highlightInstruction = true;
      } else {
        updatedPrev[index].highlightInstruction =
          !updatedPrev[index].highlightInstruction;
      }
      console.log(updatedPrev);
      return updatedPrev;
    });
  };

  const debounce = (callback, delay = THROTTLE_DELAY) => {
    var time;
    return (...args) => {
      clearTimeout(time);
      time = setTimeout(() => {
        callback(...args);
      }, delay);
    };
  };

  const [suggestions, setSuggestions] = useState([[]]);

  const searchIngredient = debounce((i, event) => {
    const name = event.target.value.toLowerCase().trim();
    if (name !== "") {
      fetch(`${API_BASE_URL_PRODUCTION}/search-ingredient?name=${name}`)
        .then((data) => data.json())
        .then((res) => {
          console.log(res);
          const search_res = res.map((search) => (
            <p
              onClick={async () => {
                Object.keys(search)
                  .filter((key) => typeof search[key] === "string")
                  .forEach((key) => {
                    search[key] =
                      search[key].charAt(0).toUpperCase() +
                      search[key].slice(1);
                  });

                console.log(search);
                updateSlots((prev) => {
                  prev[i]["Ingredient"] = search["name"];
                  prev[i]["id"] = search["id"];
                  prev[i]["Ingredient Type"] = search["ingredientType"];
                  prev[i]["Unit"] = search["displayUnit"];
                  prev[i]["Shopping unit"] = search["shoppingUnit"];
                  prev[i]["Factor"] = search["factor"];
                  prev[i]["Source"] = search["brand"];
                  prev[i]["yieldPercentage"] = search["yieldPercentage"];
                  return [...prev];
                });

                document.getElementById(`id#${i}`).readOnly = true;
                document.getElementById(`Ingredient Type#${i}`).readOnly = true;
                document.getElementById(`Unit#${i}`).readOnly = true;
                document.getElementById(`Shopping Unit#${i}`).readOnly = true;
                document.getElementById(`Factor#${i}`).readOnly = true;
                document.getElementById(`Source#${i}`).readOnly = true;

                setSuggestions((prev) => {
                  prev[i] = [];
                  return [...prev];
                });

                searchResults[i] = search;

                // 🔽 ADD THIS BLOCK TO FETCH CHOPPING STYLES
                const ingredientName = search["name"].toLowerCase().trim();
                if (ingredientName && !ingredientChoppingMap[ingredientName]) {
                  try {
                    const res = await fetch(
                      `https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev/search-ingredient?name=${ingredientName}`,
                      {
                        headers: {
                          "x-api-key":
                            "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
                        },
                      }
                    );
                    const data = await res.json();
                    const styles = data[0]?.chopping_styles || [];

                    setIngredientChoppingMap((prev) => ({
                      ...prev,
                      [ingredientName]: styles,
                    }));
                  } catch (err) {
                    console.error(
                      `Failed to fetch chopping styles for ${ingredientName}`,
                      err
                    );
                    setIngredientChoppingMap((prev) => ({
                      ...prev,
                      [ingredientName]: [],
                    }));
                  }
                }
              }}
            >
              {search.name.charAt(0).toUpperCase() + search.name.slice(1)}
            </p>
          ));

          setSuggestions((prev) => {
            prev[i] = search_res;
            return [...prev];
          });
        });
    } else {
      setSuggestions([[]]);
    }
  });

  // const [hasLoaded, setHasLoaded] = useState(false);

  // const searchIngredientsOnLoad = async () => {
  //   // Check if slots is defined
  //   if (slots && slots.length > 0) {
  //     const promises = slots.map(async (obj, i) => {
  //       const name = obj["Ingredient"].toLowerCase().trim();

  //       if (name !== "") {
  //         try {
  //           const res = await fetch(
  //             `https://a5morsuyy6.execute-api.ap-south-1.amazonaws.com/dev/search-ingredient?name=${name}`
  //           );
  //           const data = await res.json();

  //           console.log("Search Results for", name, ":", data);

  //           if (data.length > 0) {
  //             const search = data[0];

  //             updateSlots(prev => {
  //               prev[i]['Ingredient'] = search['name'];
  //               prev[i]['id'] =  search['id'];
  //               prev[i]['Ingredient Type'] =  search['Ingredient Type'];
  //               prev[i]['Unit'] =  search['Display Unit'];
  //               prev[i]['Shopping unit'] =  search['Shopping Unit'];
  //               prev[i]['Factor'] = search['factor'];
  //               prev[i]['Source'] = search['Brand'];
  //               return [...prev];
  //             });

  //             document.getElementById(`id#${i}`).readOnly = true;
  //             document.getElementById(`Ingredient Type#${i}`).readOnly = true;
  //             document.getElementById(`Unit#${i}`).readOnly = true;
  //             document.getElementById(`Shopping Unit#${i}`).readOnly = true;
  //             document.getElementById(`Factor#${i}`).readOnly = true;
  //             document.getElementById(`Source#${i}`).readOnly = true;

  //             searchResults[i] = search;
  //           }
  //         } catch (error) {
  //           console.error("Error fetching data for", name, ":", error);
  //         }
  //       }
  //     });

  //     await Promise.all(promises);
  //     console.log("Search completed");
  //     setHasLoaded(true);
  //   } else {
  //     console.error("Error: Slots is undefined.");
  //   }
  // };

  // useEffect(() => {
  //   if (!hasLoaded) {
  //     console.log("useEffect triggered");
  //     searchIngredientsOnLoad();
  //   }
  // }, [hasLoaded, slots]);

  const calculateFraction = (
    quantity,
    unit,
    factor,
    shopUnit,
    yieldPercent
  ) => {
    // console.log(yieldPercent)
    const convertPercentageToDecimal = (percentageString) => {
      const cleanedString = percentageString.replace("%", "").trim();
      const decimalNumber = parseFloat(cleanedString) / 100;
      return decimalNumber;
    };

    let unitText = unit || "";
    unitText = unitText.toLowerCase();

    let alternate_qty = quantity / factor;

    if (unitText.toLowerCase() === "unit") {
      alternate_qty = alternate_qty / convertPercentageToDecimal(yieldPercent);
      unitText = alternate_qty > 1 ? "nos." : "no.";
    }
    if (shopUnit.toLowerCase() === "grams") {
      quantity = (quantity / convertPercentageToDecimal(yieldPercent)).toFixed(
        2
      );
    }

    let intPart = Math.floor(alternate_qty);
    let decimalPart = alternate_qty - intPart;
    let roundedDecimal = Math.round(decimalPart * 4) / 4;

    if (roundedDecimal >= 1) {
      intPart += 1;
    }

    if (intPart === 0 && roundedDecimal === 0.0) {
      return "Zero value";
    }

    let fraction = "";
    if (roundedDecimal > 0) {
      switch (roundedDecimal) {
        case 0.25:
          fraction = "¼";
          break;
        case 0.5:
          fraction = "½";
          break;
        case 0.75:
          fraction = "¾";
          break;
        default:
          break;
      }
    }

    if (unitText.toLowerCase() === shopUnit.toLowerCase())
      return `${quantity} ${shopUnit}`;

    if (unitText.toLowerCase() === "handful") {
      intPart = "1";
      fraction = "";
    }

    if (fraction !== "") {
      return `${
        intPart > 0 ? `${intPart} ${fraction}` : fraction
      } ${unitText} / ${quantity} ${shopUnit}`;
    } else {
      return `${intPart} ${unitText} / ${quantity} ${shopUnit}`;
    }
  };

  const [prepStyles, setPrepStyles] = useState(null);

  // useEffect(() => {
  //   const fetchPrepStyles = async () => {
  //     try {
  //       const response = await fetch(
  //         `${API_BASE_URL_PRODUCTION}/preparation-styles`,
  //         {
  //           method: "GET",
  //           headers: {
  //             "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
  //           },
  //         }
  //       );
  //       const data = await response.json();
  //       const prepStylesMap = data.reduce((map, item) => {
  //         map[item.DisplayValue] = item.Key;
  //         return map;
  //       }, {});
  //       setPrepStyles(prepStylesMap);
  //       updateSlots((prevSlots) => {
  //         return prevSlots.map((slot) => ({
  //           ...slot,
  //           prepStyle: prepStylesMap[slot["Chopping Style"]],
  //         }));
  //       });
  //     } catch (error) {
  //       console.error("Error fetching preparation styles:", error);
  //     }
  //   };
  //   fetchPrepStyles();
  // }, []);

  console.log("ingredientChoppingMap", ingredientChoppingMap);
  return (
    <>
      {slots.map((obj, i) => (
        <div className="ingredients" key={i} id={i}>
          <div className="markButtons">
            <button
              type="button"
              className={`markButton ${obj.optional ? "active" : ""}`}
              onClick={() => handleMarkOptional(i)}
              disabled={isDisabled}
            >
              Optional
            </button>

            <button
              type="button"
              className={`markButton ${
                obj.marinationIngredient ? "active" : ""
              }`}
              onClick={() => handleMarinationIngredient(i)}
              disabled={isDisabled}
            >
              Marination Ingredient
            </button>

            <button
              type="button"
              className={`markButton ${obj.marinated ? "active" : ""}`}
              onClick={() => handleMarinated(i)}
              disabled={isDisabled}
            >
              Marinated
            </button>

            <button
              type="button"
              className={`markButton ${
                obj.highlightInstruction ? "active" : ""
              }`}
              onClick={() => handleHighlightInstruction(i)}
            >
              Highlight Instruction
            </button>
          </div>

          <div className="ingredientsRow">
            <div className="ingredientSlot">
              <label>Slot</label>

              <select
                className="ingredientSelect"
                name="Slot"
                value={obj["Slot"]}
                key={`slot#${i}`}
                onChange={(event) => handleChange(i, event)}
                required
                disabled={isDisabled}
              >
                <option value="">Select Slot</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
              </select>
            </div>

            <div className="ingredientName">
              <div>
                <label>Ingredient</label>
                <input
                  type="text"
                  name="Ingredient"
                  value={obj["Ingredient"]}
                  className="ingredientInput"
                  id={`Ingredient#${i}`}
                  key={`Ingredient#${i}`}
                  required
                  onChange={(event) => handleChange(i, event)}
                  onKeyUp={(event) => searchIngredient(i, event)}
                  disabled={isDisabled}
                />
              </div>
              {i < suggestions.length ? (
                suggestions[i] !== undefined && suggestions[i].length > 0 ? (
                  <div className="ing_suggestions">{suggestions[i]}</div>
                ) : (
                  <div></div>
                )
              ) : (
                <></>
              )}
            </div>
          </div>

          <div className="ingredientsRow">
            <div className="ingredientName">
              <label>ID</label>
              <input
                type="text"
                name="id"
                value={obj["id"]}
                key={`id#${i}`}
                id={`id#${i}`}
                required
                onChange={(event) => handleChange(i, event)}
                className="ingredientInput"
                readOnly
              />
            </div>
            <div className="ingredientSlot">
              <label>Chopping Style</label>
              <select
                type="text"
                name="Chopping Style"
                value={obj["Chopping Style"]}
                key={`Chopping Style#${i}`}
                className="ingredientSelect"
                onChange={(event) => {
                  handleChange(i, event);
                }}
                disabled={
                  !ingredientChoppingMap[obj["Ingredient"]?.toLowerCase()] ||
                  ingredientChoppingMap[obj["Ingredient"]?.toLowerCase()]
                    .length === 0
                }
              >
                <option value="">None</option>
                {(ingredientChoppingMap[obj["Ingredient"]?.toLowerCase()] || [])
                  .filter((val) => val && val.toLowerCase() !== "none")
                  .map((val) => (
                    <option key={val} value={val}>
                      {val}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="ingredientsRow">
            <div className="ingredientName">
              <label>Factor</label>
              <input
                type="text"
                name="Factor"
                value={obj["Factor"]}
                key={`Factor#${i}`}
                id={`Factor#${i}`}
                required
                // pattern="\d+(\.\d{1,2})?"
                // title="Please enter a valid number"
                onChange={(event) => handleChange(i, event)}
                className="ingredientInput"
                readOnly
              />
            </div>

            <div className="ingredientName">
              <label>Ingredient Type</label>
              <input
                type="text"
                name="Ingredient Type"
                value={obj["Ingredient Type"]}
                key={`Ingredient Type#${i}`}
                id={`Ingredient Type#${i}`}
                required
                onChange={(event) => handleChange(i, event)}
                className="ingredientInput"
                disabled
              />
            </div>
          </div>

          <div className="ingredientsRow">
            <div className="ingredientName">
              <label>Quantity</label>
              <input
                type="text"
                name="Quantity"
                value={obj["Quantity"]}
                key={`Quantity#${i}`}
                required
                onChange={(event) => handleChange(i, event)}
                className="ingredientInput"
                disabled={isDisabled}
              />
            </div>

            <div className="ingredientName">
              <label>Shopping Unit</label>
              {searchResults[i] && Object.keys(searchResults[i]).length > 0 && (
                <select
                  name="Shopping unit"
                  value={obj["Shopping unit"].toLowerCase()}
                  key={`Shopping Unit#${i}`}
                  id={`Shopping Unit#${i}`}
                  onChange={(event) => handleChange(i, event)}
                  className="ingredientInput"
                  disabled
                >
                  {FormConst.ingredientUnits
                    .filter(
                      (unit) =>
                        searchResults[i][unit] !== undefined &&
                        searchResults[i][unit].trim() !== "" &&
                        parseFloat(searchResults[i][unit]) > 0
                    )
                    .map((unit) => (
                      <option key={unit}>{unit}</option>
                    ))}
                </select>
              )}
              {!(
                searchResults[i] && Object.keys(searchResults[i]).length > 0
              ) && (
                <input
                  type="text"
                  name="Shopping unit"
                  value={obj["Shopping unit"].toLowerCase()}
                  key={`Shopping Unit#${i}`}
                  id={`Shopping Unit#${i}`}
                  onChange={(event) => handleChange(i, event)}
                  className="ingredientInput"
                  readOnly
                />
              )}
            </div>
          </div>

          <div className="ingredientsRow">
            <div className="ingredientName">
              <label>Display Unit</label>
              {searchResults[i] && Object.keys(searchResults[i]).length > 0 && (
                <select
                  name="Unit"
                  value={obj["Unit"].toLowerCase()}
                  key={`Unit#${i}`}
                  id={`Unit#${i}`}
                  onChange={(event) => handleChange(i, event)}
                  className="ingredientInput"
                >
                  {FormConst.ingredientUnits
                    .filter(
                      (unit) =>
                        searchResults[i][unit] !== undefined &&
                        searchResults[i][unit].trim() !== "" &&
                        parseFloat(searchResults[i][unit]) > 0
                    )
                    .map((unit) => (
                      <option key={unit}>{unit}</option>
                    ))}
                </select>
              )}
              {!(
                searchResults[i] && Object.keys(searchResults[i]).length > 0
              ) && (
                <input
                  type="text"
                  name="Unit"
                  value={obj["Unit"].toLowerCase()}
                  key={`Unit#${i}`}
                  id={`Unit#${i}`}
                  onChange={(event) => handleChange(i, event)}
                  className="ingredientInput"
                  readOnly
                />
              )}
            </div>

            <div className="ingredientName">
              <label>Source</label>
              <input
                type="text"
                name="Source"
                value={obj["Source"]}
                key={`Source#${i}`}
                id={`Source#${i}`}
                onChange={(event) => handleChange(i, event)}
                className="ingredientInput"
                readOnly
              />
            </div>
          </div>

          <div className="ingredientsRow">
            {/* <div className="ingredientName">
              <label>Preparation Style</label>
              <select
                type="text"
                name="prepStyle"
                value={prepStyles ? prepStyles[obj["Chopping Style"]] : ""}
                key={`prepStyle#${i}`}
                className="ingredientSelect"
                onChange={(event) => handleChange(i, event)}
                disabled
              >
                <option value="">Select Preparation Style</option>
                {prepStyles &&
                  obj["Chopping Style"] &&
                  Object.keys(prepStyles).map((key) => (
                    <option key={key} value={prepStyles[key]}>
                      {prepStyles[key]}
                    </option>
                  ))}
              </select>
            </div> */}

            <div className="ingredientName">
              <label>Preparation Time</label>
              <input
                type="text"
                name="prepTime"
                value={obj["prepTime"]}
                key={`prepTime#${i}`}
                id={`prepTime#${i}`}
                onChange={(event) => handleChange(i, event)}
                className="ingredientInput"
              />
            </div>
          </div>

          <label style={{ marginLeft: "8px" }}>Preparation Instructions</label>
          <div className="ingredientsRow">
            <textarea
              name="prepInstructions"
              value={obj["prepInstructions"]}
              onChange={(event) => handleChange(i, event)}
              key={`prepInstructions#${i}`}
              id={`prepInstructions#${i}`}
              rows="4"
              style={{
                height: "auto",
                lineHeight: "1.5",
                resize: "none",
              }}
            ></textarea>
          </div>

          <label style={{ marginLeft: "8px" }}>Trivia</label>
          <div className="ingredientsRow">
            <textarea
              name="trivia"
              value={obj["trivia"]}
              onChange={(event) => handleChange(i, event)}
              key={`trivia#${i}`}
              id={`trivia#${i}`}
              rows="4"
              style={{
                height: "auto",
                lineHeight: "1.5",
                resize: "none",
              }}
            ></textarea>
          </div>

          <div className="previewRow">
            <div className="previewBox">
              {`${
                obj["Factor"] !== ""
                  ? calculateFraction(
                      obj["Quantity"],
                      obj["Unit"],
                      parseFloat(obj["Factor"]),
                      obj["Shopping unit"],
                      obj["yieldPercentage"]
                    )
                  : ""
              }`}
            </div>
          </div>

          <div className="ingredientsRow">
            <div className="ingredientButtons">
              <input
                type="button"
                value="-"
                onClick={() => handleRemove(i)}
                disabled={isDisabled}
              />
              <input
                type="button"
                value="+"
                onClick={() => handleAdd(i)}
                disabled={isDisabled}
              />
            </div>
          </div>
        </div>
      ))}
    </>
  );
};

export default IngredientsEdit;
