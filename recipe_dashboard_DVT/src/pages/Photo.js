import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Photo.css";
import EDIT from "../assets/edit-button.svg";
import LOADING from "../assets/loading.gif";
import {
  API_BASE_URL_PRODUCTION,
  API_BASE_URL,
  S3_BUCKET,
  IS_ADMIN,
} from "../data/constants";

const isDisabled = !IS_ADMIN;

const Photo = ({
  dish,
  onCardActivation,
  isActive,
  carouselItems,
  refreshData,
}) => {
  const navigate = useNavigate();
  const [EditServingsFlag, setEditServingsFlag] = useState(false);
  const [servingsArray, setServingsArray] = useState();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setEditServingsFlag(false);
      setServingsArray(null);
    }
  }, [isActive]);

  const fetchRecipeData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/dish/all-recipes?dishID=${dish[0].DishID}`
      );
      const data = await response.json();
      setIsLoading(false);
      return data;
    } catch (error) {
      console.error("Error fetching recipe data:", error);
      setIsLoading(false);
      return null;
    }
  };

  const handleEdit = async () => {
    if (isActive) {
      onCardActivation(null);
      setEditServingsFlag(false);
      setServingsArray(null);
      return;
    }
    onCardActivation(dish[0].DishID);

    const recipeData = await fetchRecipeData();
    console.log(recipeData);
    if (recipeData && recipeData.length > 0) {
      setServingsArray(
        recipeData.map((item) =>
          item.Servings !== undefined ? item.Servings : null
        )
      );
      setEditServingsFlag(true);
    }
  };

  const handleClick = async (event) => {
    const recipeData = await fetchRecipeData();
    if (recipeData) {
      let val = event.target.innerText.split(" ")[1];
      let recipe = recipeData.filter((item) => item.Servings === val);
      navigate("/edit", {
        state: {
          Info: dish[0],
          Recipe: recipe[0],
          recipesData: recipeData,
          isPublished: dish[0].isPublished,
        },
      });
    }
  };

  const handleAddMoreServings = async () => {
    const recipeData = await fetchRecipeData();
    console.log(recipeData);
    if (recipeData && recipeData.length > 0) {
      const existingServings = recipeData?.map((item) => item.Servings) || [];
      navigate("/add-more-servings", {
        state: {
          Info: dish[0],
          Recipe: recipeData[0],
          ExistingServings: existingServings,
        },
      });
    }
  };

  const [publishDish, setPublishDish] = useState(dish[0]?.isPublished || false);
  const handlePublishDish = () => {
    try {
      if (carouselItems && carouselItems.length > 0) {
        const carouselItem =
          carouselItems.Veg.find((item) => item.dishId === dish[0].DishID) ||
          carouselItems.Any.find((item) => item.dishId === dish[0].DishID);
        if (carouselItem && dish[0].isPublished) {
          window.alert(
            "This dish is already published in the marketing carousel. Please remove it from the carousel first to unpublish it."
          );
          return;
        }
      }

      if (dish[0].DishID) {
        const alert_message = dish[0].isPublished
          ? "Are you sure you want to unpublish this dish?"
          : "Are you sure you want to publish this dish?";
        if (window.confirm(alert_message)) {
            const newPublishState = !publishDish;
            setPublishDish(newPublishState);

            if (refreshData) refreshData();
          const updated_dish = {
            ...dish[0],
            isPublished: !publishDish,
            publishHistory: [
              ...(dish[0].publishHistory || []),
              {
                action: !publishDish ? "Published" : "Unpublished",
                timestamp: Math.floor(Date.now() / 1000),
                editor: localStorage.getItem("user"),
              },
            ].sort((a, b) => a.timestamp - b.timestamp),
          };
          console.log(updated_dish);

          fetch(`${API_BASE_URL}/dish`, {
            method: "PATCH",
            body: JSON.stringify(updated_dish),
          })
            .then((response) => response.json())
            .then((data) => {
              setPublishDish(updated_dish.isPublished);
            })
            .catch((error) => {
              console.error(error);
            });

          let DishID = dish[0].DishID;
          fetch(`${API_BASE_URL}/dish-features/dishID?DishID=${DishID}`)
            .then((response) => response.json())
            .then((data) => {
              const updatedData = {
                ...data,
                isPublished: !publishDish,
              };

              fetch(`${API_BASE_URL}/dish-features`, {
                method: "PATCH",
                body: JSON.stringify(updatedData),
              })
                .then((response) => response.json())
                .then((data) => {
                  console.log(data);
                })
                .catch((secondError) => {
                  console.error(secondError);
                });
            })
            .catch((error) => {
              console.error(error);
            });
        }
      } else console.log("Error occurred, dish is : " + dish.toString());
    } catch (error) {
      console.error(error);
    }
  };

  const [isCopied, setIsCopied] = useState(false);
  const copyToClipboard = () => {
    const tempInput = document.createElement("input");
    tempInput.value = dish[0].DishID;
    document.body.appendChild(tempInput);

    tempInput.select();
    document.execCommand("copy");
    setIsCopied(true);

    document.body.removeChild(tempInput);

    setTimeout(() => {
      setIsCopied(false);
    }, 2000);
  };

  const [imageUrl, setImageUrl] = useState(null);
  useEffect(() => {
    const fetchImageUrl = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL_PRODUCTION}/presigned-url?bucket=${S3_BUCKET}&key=${dish[0].DishImage}`,
          {
            method: "GET",
            headers: {
              "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
            },
          }
        );
        if (!response.ok) {
          console.log(response);
          throw new Error("Network response was not ok");
        }
        const url = await response.json();
        setImageUrl(url);
      } catch (error) {
        console.error("Error fetching image URL:", error);
      }
    };

    fetchImageUrl();
  }, [dish]);

  const [showInfo, setShowInfo] = useState(false);

  return (
    <>
      {dish[0] !== undefined && dish[0]["DishImage"] !== undefined ? (
        <div className="photo">
          <img src={imageUrl} alt={dish[0].DishName} className="photoImage" />
          <div
            className={`photoInfo ${showInfo ? "visible" : "hidden"}`}
            onMouseEnter={() => setShowInfo(true)}
            onMouseLeave={() => setShowInfo(false)}
          >
            <p>
              Created on:{" "}
              {new Date(dish[0]["CreatedOn"] * 1000).toLocaleString("en-GB")}
              <br />
              by {dish[0]["Creator"]}
              <br />
              Updated on:{" "}
              {new Date(dish[0]["LastUpdated"] * 1000).toLocaleString("en-GB")}
            </p>
          </div>

          <p className="photoNameAndId">
            {dish[0].DishName}
            <br />
            {dish[0].DishID}
            <span
              onClick={copyToClipboard}
              style={{ cursor: "pointer", marginLeft: 10 }}
            >
              {!isCopied ? " 📋" : "✔️"}
            </span>
          </p>

          <div className="button-tray">
            <div className="recipe-btn">
              {!publishDish ? (
                <button
                  id="publish"
                  onClick={handlePublishDish}
                  disabled={isDisabled}
                >
                  Publish
                </button>
              ) : (
                <button
                  id="publish"
                  onClick={handlePublishDish}
                  style={{ backgroundColor: "green" }}
                  disabled={isDisabled}
                >
                  Published
                </button>
              )}

              <button
                id="add-serving-btn"
                onClick={handleAddMoreServings}
                disabled={isDisabled}
              >
                Add serving
              </button>

              {EditServingsFlag && servingsArray.length > 0 && isActive && (
                <div className="editServingsDropdown">
                  {servingsArray.map((serving, i) =>
                    serving ? (
                      <p className="servingSize" key={i} onClick={handleClick}>
                        {`Serving ${serving}`}
                      </p>
                    ) : null
                  )}
                </div>
              )}

              <button className="edit-button" onClick={handleEdit}>
                {!isLoading ? (
                  <img
                    style={{ height: "30px", width: "auto" }}
                    src={EDIT}
                    alt="Edit"
                  />
                ) : (
                  <img
                    style={{ height: "30px", width: "auto" }}
                    src={LOADING}
                    alt="Loading"
                  />
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};

export default Photo;
