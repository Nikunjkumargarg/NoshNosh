import React, { useState } from 'react';
import Photo from './Photo';
import '../App.css';

const PhotoContainer = props => {
    const [activeCard, setActiveCard] = useState(null);
    const handleCardActivation = (dishId) => {
        if (activeCard === dishId) {
            setActiveCard(null);
        } else {
            setActiveCard(dishId);
        }
    };

    
    const display = () => {
        const dishDetails = {};
        const missingDishIDs = new Set();

        for (let i = 0; i < props.data.length; i++) {
            let dishId = props.data[i].DishID;
            let sk = props.data[i].SK;
            if (dishId in dishDetails) {
                dishDetails[dishId][sk] = props.data[i];
            } else {
                dishDetails[dishId] = {
                    [sk]: props.data[i]
                };
            }
        }

        const dishData =  Object.values(dishDetails);
        const sortedDishes = dishData
            .filter((dish) => Object.keys(dish).some((sk) => sk.includes('INFO')))
            .sort((dishA, dishB) => {
                const infoA = dishA[Object.keys(dishA).find((sk) => sk.includes('INFO'))];
                const infoB = dishB[Object.keys(dishB).find((sk) => sk.includes('INFO'))];

                if (!infoA || !infoA.DishName) {
                    missingDishIDs.add(infoA.DishID);
                    return 1;
                }
                if (!infoB || !infoB.DishName) {
                    missingDishIDs.add(infoB.DishID);
                    return -1;
                }

                const nameA = infoA.DishName.toLowerCase();
                const nameB = infoB.DishName.toLowerCase();

                const isPublishedA = infoA.isPublished;
                const isPublishedB = infoB.isPublished;

                if (isPublishedA && !isPublishedB) {
                    return -1;
                } else if (!isPublishedA && isPublishedB) {
                    return 1;
                } else {
                    // If both are published or both are not published, sort by name.
                    if (nameA < nameB) {
                        return -1;
                    } else if (nameA > nameB) {
                        return 1;
                    } else {
                        return 0;
                    }
                }
            }
        );

        if (missingDishIDs.size > 0) {
            console.error("Dishes with missing DishName IDs:",  Array.from(missingDishIDs));
        }

        return sortedDishes.map((obj, index) => {
            const dish = [];
            const existingServings = [];
            const keys = Object.keys(obj);
            for (let i = 0; i < keys.length; i++) {
                if (keys[i].includes('INFO')) {
                    dish.push(obj[keys[i]]);
                    break;
                }
            }

            // for (let i = 0; i < keys.length; i++) {
            //     if (keys[i].includes('RECIPE')) {
            //         dish.push(obj[keys[i]]);
            //         existingServings.push(obj[keys[i]]['Servings'])
            //     }
            // }
            return <Photo key={index} dish={dish} carouselItems={props.carouselItems}
                isActive={activeCard === dish[0].DishID}
                onCardActivation={handleCardActivation} 
                refreshData = {props.refreshData}
            // existingServings={existingServings}
            />
        })
    }

    return (
        <>
            <section className='photoContainer'>
                {display()}
            </section>
        </>
    );
}

export default PhotoContainer;