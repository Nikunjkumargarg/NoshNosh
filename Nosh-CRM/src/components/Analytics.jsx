import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import "../styles/Devices.css";
import Spinner from "./Spinner";
import "../styles/Analytics.css";
import { NOSH_DASHBOARDS_BASE_URL } from "../config/apiConfig";

const Analytics = ({ cookings, feedbacks, dishes }) => {
  console.log("cooking dataaaaaaaaa", cookings);
  console.log("feedback dataaaaaaaaaaaa", feedbacks);
  const [userWiseCookings, setUserWiseCookings] = useState({});
  const [userWiseFeedbacks, setUserWiseFeedbacks] = useState({});
  const [timePeriod, setTimePeriod] = useState("week");
  const [selectedTable, setSelectedTable] = useState("cookings");
  const [highRatedDishes, setHighRatedDishes] = useState([]);
  const [lowRatedDishes, setLowRatedDishes] = useState([]);
  const [dishesAddedLastWeek, setDishesAddedLastWeek] = useState([]);
  const [dishesAddedLastMonth, setDishesAddedLastMonth] = useState([]);
  const [userCityMap, setUserCityMap] = useState({});
  const [city, setCity] = useState("All");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [CookingStats, setCookingStats] = useState(null);

  useEffect(() => {
    fetchSearchData();
  }, []);

  useEffect(() => {
    categorizeDishes();
  }, [feedbacks, dishes, userCityMap]);

  useEffect(() => {
    handleTimePeriodChange(timePeriod);
  }, [timePeriod, cookings]);

  useEffect(() => {
    console.log("gggginomc");
    if (selectedTable === "feedback") {
      console.log("comingggg");
      fetchFeedbackStats();
    }
  }, [selectedTable]);

  const fetchFeedbackStats = async () => {
    try {
      console.log("fetch");
      if (CookingStats) return;
      const res = await fetch(
        `${NOSH_DASHBOARDS_BASE_URL}/cooking_timebased_prod`,
        {
          headers: {
            "x-api-key": "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3",
          },
        }
      );
      const data = await res.json();
      // Assuming API returns something like:
      // { week: { cookedDish: 5, amountCooking: 20 }, month: {...}, all: {...} }
      setCookingStats(data);
    } catch (error) {
      console.error("Error fetching feedback stats:", error);
    }
  };

  const fetchSearchData = () => {
    fetch(`${NOSH_DASHBOARDS_BASE_URL}/user-nosh-search`)
      .then((response) => response.json())
      .then((searchData) => {
        let userCityMap = {};
        searchData.forEach((user) => {
          userCityMap[`USER#${user.userId}`] = user.city;
        });
        setUserCityMap(userCityMap);
      });
  };

  const handleTimePeriodChange = (period) => {
    let timeDifference = 0;
    const currentTime = Date.now();
    let startDate, endDate;

    if (period === "all") {
      timeDifference = Infinity;
    } else if (period === "week") {
      timeDifference = 7 * 24 * 60 * 60 * 1000;
    } else if (period === "month") {
      timeDifference = 30 * 24 * 60 * 60 * 1000;
    } else if (period === "custom") {
      startDate = new Date(customStartDate).getTime();
      endDate = new Date(customEndDate).getTime();
      if (isNaN(startDate) || isNaN(endDate)) {
        console.error("Invalid date range");
        return;
      }
    }

    const filteredCookings = cookings.filter((cooking) => {
      const cookingTime = Number(cooking.timestamp);
      if (period === "custom") {
        const startDateObj = new Date(customStartDate);
        startDateObj.setHours(0, 0, 0, 0);

        const endDateObj = new Date(customEndDate);
        endDateObj.setHours(23, 59, 59, 999);
        const startDate = startDateObj.getTime();
        const endDate = endDateObj.getTime();

        return cookingTime >= startDate && cookingTime <= endDate;
      } else {
        return (
          cooking.isCompleted === true &&
          currentTime - cookingTime <= timeDifference
        );
      }
    });

    console.log("filteredCookings", filteredCookings);
    const filteredFeedbacks = feedbacks.filter((feedback) => {
      const feedbackTime = feedback.timestamp;
      if (period === "custom") {
        return feedbackTime >= startDate && feedbackTime <= endDate;
      } else {
        return currentTime - feedbackTime <= timeDifference;
      }
    });

    const newUserWiseCookings = {};
    const newUserWiseFeedbacks = {};

    filteredCookings.forEach((cooking) => {
      if (cooking.username === "Not Found") {
        return;
      }

      // if (!cooking.timestamp ) {
      if (newUserWiseCookings[cooking.userId]) {
        newUserWiseCookings[cooking.userId].number++;
      } else {
        newUserWiseCookings[cooking.userId] = {
          number: 1,
          name: cooking.username,
          userId: cooking.userId.split("#")[1],
          deviceId: cooking.deviceId,
          city: userCityMap[cooking.userId],
        };
        // }s
      }
    });
    console.log("newUserWiseCookings", newUserWiseCookings);

    filteredFeedbacks.forEach((feedback) => {
      if (feedback.userId) {
        if (!newUserWiseFeedbacks[feedback.userId]) {
          newUserWiseFeedbacks[feedback.userId] = {
            feedbackNumber: 0,
            totalRating: 0,
            name: feedback.username,
            userId: feedback.userId,
            deviceId: feedback.deviceId,
            overallTaste: 0,
            city: userCityMap[feedback.userId],
          };
        }
        newUserWiseFeedbacks[feedback.userId].feedbackNumber++;

        const overallTaste = parseFloat(feedback.overallTaste) || 0;
        newUserWiseFeedbacks[feedback.userId].overallTaste += overallTaste;
      }
    });

    console.log(newUserWiseFeedbacks);
    Object.values(newUserWiseFeedbacks).forEach((user) => {
      user.averageCookingExperience = (
        user.cookingExperience / user.feedbackNumber
      ).toFixed(2);
      user.averageTaste = (user.overallTaste / user.feedbackNumber).toFixed(2);
    });

    setUserWiseCookings(newUserWiseCookings);
    setUserWiseFeedbacks(newUserWiseFeedbacks);
  };

  const categorizeDishes = () => {
    const currentTime = Date.now();
    let dish_freq_map = {};

    let dishCreatedOnMap = {};
    dishes.forEach((dish) => {
      if (dish.DishID && dish.CreatedOn) {
        dishCreatedOnMap[dish.DishID] = parseInt(dish.CreatedOn, 10) * 1000;
      }
    });

    const filteredDishesLastWeek = dishes.filter((dish) => {
      const createdOn = parseInt(dish.CreatedOn, 10) * 1000;
      return Date.now() - createdOn <= 7 * 24 * 60 * 60 * 1000;
    });
    setDishesAddedLastWeek(filteredDishesLastWeek);

    console.log(filteredDishesLastWeek);
    const filteredDishesLastMonth = dishes.filter((dish) => {
      const createdOn = parseInt(dish.CreatedOn, 10) * 1000;
      return (
        Date.now() - createdOn > 7 * 24 * 60 * 60 * 1000 &&
        Date.now() - createdOn <= 30 * 24 * 60 * 60 * 1000
      );
    });
    setDishesAddedLastMonth(filteredDishesLastMonth);

    feedbacks?.forEach((item) => {
      // if ("dishId" in item && item.timestamp <= oneMonthAgo) {
      let overall_taste = parseFloat(item["overallTaste"] || 0);
      if (overall_taste !== 0.0) {
        if (!(item["dishId"] in dish_freq_map)) {
          dish_freq_map[item["dishId"]] = {
            dishname:
              dishes.filter((dish) => dish.DishID === item["dishId"])[0]
                ?.DishName || "Not Found",
            totalRating: 0,
            count: 0,
            createdOn: dishCreatedOnMap[item["dishId"]] || null,
          };
        }

        dish_freq_map[item["dishId"]].totalRating += overall_taste;
        dish_freq_map[item["dishId"]].count += 1;
        // }
      }
    });
    const highRated = [];
    const lowRated = [];

    Object.entries(dish_freq_map).forEach(([dishId, dish]) => {
      if (dish.count > 0) {
        const averageRating = dish.totalRating / dish.count;
        dish.createdOn = dish.createdOn
          ? new Date(dish.createdOn).toLocaleDateString("en-GB")
          : "Not found";

        if (averageRating >= 4) {
          highRated.push({
            dishId,
            dishname: dish.dishname,
            count: dish.count,
            averageRating,
            createdOn: dish.createdOn,
          });
        } else {
          lowRated.push({
            dishId,
            dishname: dish.dishname,
            count: dish.count,
            averageRating,
            createdOn: dish.createdOn,
          });
        }
      }
    });
    highRated.sort((a, b) => b.count - a.count);
    lowRated.sort((a, b) => b.count - a.count);
    setHighRatedDishes(highRated);
    setLowRatedDishes(lowRated);
  };

  const filteredUserWiseCookings = useMemo(() => {
    console.log("userwisecookings", userWiseCookings);
    if (city === "All") return Object.values(userWiseCookings);
    if (city === "No Region")
      return Object.values(userWiseCookings).filter(
        (user) => user.city === null
      );
    return Object.values(userWiseCookings).filter((user) => user.city === city);
  }, [userWiseCookings, city]);

  const filteredUserWiseFeedbacks = useMemo(() => {
    if (city === "All") return Object.values(userWiseFeedbacks);
    if (city === "No Region")
      return Object.values(userWiseFeedbacks).filter(
        (user) => user.city === null
      );
    return Object.values(userWiseFeedbacks).filter(
      (user) => user.city === city
    );
  }, [userWiseFeedbacks, city]);

  const sortedUserWiseCookings = filteredUserWiseCookings.sort(
    (a, b) => b.number - a.number
  );
  console.log("sorted user wise cookings", sortedUserWiseCookings);
  const sortedUserWiseFeedbacks = filteredUserWiseFeedbacks.sort(
    (a, b) => b.feedbackNumber - a.feedbackNumber
  );

  return (
    <div className="analytics-container">
      <div className="analytics-sidebar">
        <button
          onClick={() => setSelectedTable("cookings")}
          className={selectedTable === "cookings" ? "active" : ""}
        >
          Cookings
        </button>
        <button
          onClick={() => setSelectedTable("feedback")}
          className={selectedTable === "feedback" ? "active" : ""}
        >
          Feedback
        </button>
        <button
          onClick={() => setSelectedTable("ratings")}
          className={selectedTable === "ratings" ? "active" : ""}
        >
          Ratings
        </button>
        <button
          onClick={() => setSelectedTable("newDishes")}
          className={selectedTable === "newDishes" ? "active" : ""}
        >
          New Dishes
        </button>
      </div>

      <div className="analytics-content">
        <div className="table-container">
          {(selectedTable === "cookings" || selectedTable === "feedback") && (
            <>
              <div className="analytics-header">
                <h2>
                  {selectedTable === "cookings" ? "Cooking" : "Feedback"} Stats
                </h2>

                <div className="region-select-container">
                  <label>Region:</label>
                  <select
                    className="city-select"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  >
                    <option value="All">All</option>
                    <option value="Bangalore">Bangalore</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="US">US</option>
                    <option value="No Region">No Region</option>
                  </select>
                </div>

                <div className="custom-date-range">
                  <label>Start Date</label>
                  <input
                    type="date"
                    placeholder="Start date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    max={new Date().toISOString().split("T")[0]}
                  />
                  <label>End Date</label>
                  <input
                    type="date"
                    placeholder="End date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    max={new Date().toISOString().split("T")[0]}
                  />
                  <button
                    onClick={() => setTimePeriod("custom")}
                    className="logout-button"
                  >
                    Apply
                  </button>
                </div>
              </div>
              <div className="time-period-row">
                <div className="view-switch">
                  <button
                    className={`view-changing-button ${
                      timePeriod === "week" ? "active" : ""
                    }`}
                    onClick={() => setTimePeriod("week")}
                  >
                    Last 7 Days
                  </button>
                  <button
                    className={`view-changing-button ${
                      timePeriod === "month" ? "active" : ""
                    }`}
                    onClick={() => setTimePeriod("month")}
                  >
                    Last 30 Days
                  </button>
                  <button
                    className={`view-changing-button ${
                      timePeriod === "all" ? "active" : ""
                    }`}
                    onClick={() => setTimePeriod("all")}
                  >
                    All Time
                  </button>
                </div>
                {selectedTable === "feedback" && (
                  <div className="summary-text">
                    {CookingStats ? (
                      <>
                        Cooked Dish: {CookingStats[timePeriod]?.cookedDish || 0}
                        , Amount of Cooking:{" "}
                        {CookingStats[timePeriod]?.amountCooking || 0}
                      </>
                    ) : (
                      "Loading cooking stats..."
                    )}
                  </div>
                )}
              </div>
              {timePeriod === "custom" && (
                <button
                  className={`view-changing-button ${
                    timePeriod === "custom" ? "active" : ""
                  }`}
                  // onClick={() => setTimePeriod('custom')}
                >
                  Custom
                </button>
              )}
            </>
          )}

          {selectedTable === "cookings" && (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Number of cookings</th>
                  <th>City/ Region</th>
                </tr>
              </thead>
              <tbody>
                {sortedUserWiseCookings.map((data) => (
                  <tr key={data.userId}>
                    <td>
                      <Link
                        to={`/devices/${data.deviceId}/${data.userId}`}
                        className="link"
                      >
                        {data.name !== "" ? data.name : "*NO NAME*"}
                      </Link>
                    </td>
                    <td>{data.number}</td>
                    <td>{data.city}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {selectedTable === "feedback" && (
            <>
              {sortedUserWiseFeedbacks.length > 0 ? (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Number of feedback</th>
                      <th>Average Taste</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedUserWiseFeedbacks.map((data) => (
                      <tr key={data.userId}>
                        <td>
                          <Link
                            to={`/devices/${data.deviceId}/${data.userId}`}
                            className="link"
                          >
                            {data.name !== "" ? data.name : "*NO NAME*"}
                          </Link>
                        </td>
                        <td>{data.feedbackNumber}</td>
                        <td>{data.averageTaste}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <Spinner />
              )}
            </>
          )}

          {selectedTable === "ratings" && (
            <>
              <h2>Dishes with Average Ratings {">="} 4</h2>
              <table className="table">
                <thead>
                  <tr>
                    <th>Dish Name</th>
                    <th>Dish ID</th>
                    <th>Number of feedback</th>
                    <th>Average Rating</th>
                    <th>Created On</th>
                  </tr>
                </thead>
                <tbody>
                  {highRatedDishes.map((dish, index) => (
                    <tr key={index}>
                      <td>{dish.dishname}</td>
                      <td>{dish.dishId}</td>
                      <td>{dish.count}</td>
                      <td>{dish.averageRating.toFixed(2)}</td>
                      <td>{dish.createdOn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <br />
              <h2>Dishes with Average Ratings {"<"} 4</h2>
              <table className="table">
                <thead>
                  <tr>
                    <th>Dish Name</th>
                    <th>Dish ID</th>
                    <th>Number of feedback</th>
                    <th>Average Rating</th>
                    <th>Created On</th>
                  </tr>
                </thead>
                <tbody>
                  {lowRatedDishes.map((dish, index) => (
                    <tr key={index}>
                      <td>{dish.dishname}</td>
                      <td>{dish.dishId}</td>
                      <td>{dish.count}</td>
                      <td>{dish.averageRating.toFixed(2)}</td>
                      <td>{dish.createdOn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {selectedTable === "newDishes" && (
            <>
              <h2>Dishes Added in the Last Week</h2>
              <table className="table">
                <thead>
                  <tr>
                    <th>Dish Name</th>
                    <th>Dish ID</th>
                    <th>Created On</th>
                    <th>Publish Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dishesAddedLastWeek.map((dish) => (
                    <tr key={dish.DishID}>
                      <td>{dish.DishName}</td>
                      <td>{dish.DishID}</td>
                      <td>
                        {new Date(
                          parseInt(dish.CreatedOn, 10) * 1000
                        ).toLocaleDateString("en-GB")}
                      </td>
                      <td>{dish.isPublished ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h2>Dishes Added from Last Week to Last Month</h2>
              <table className="table">
                <thead>
                  <tr>
                    <th>Dish ID</th>
                    <th>Dish Name</th>
                    <th>Created On</th>
                    <th>Publish Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dishesAddedLastMonth.map((dish) => (
                    <tr key={dish.DishID}>
                      <td>{dish.DishName}</td>
                      <td>{dish.DishID}</td>
                      <td>
                        {new Date(
                          parseInt(dish.CreatedOn, 10) * 1000
                        ).toLocaleDateString("en-GB")}
                      </td>
                      <td>{dish.isPublished ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
