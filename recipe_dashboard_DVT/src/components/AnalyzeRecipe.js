import React, { useEffect, useState } from "react";
import "../styles/AnalyzeRecipe.css";
import FileInput from "./FileInput";
import Navbar from "../pages/Navbar";

const AnalyzeRecipe = () => {
    const [recipeContent, setRecipeContent] = useState("");
    const [recipeName, setRecipeName] = useState("");
    const [analyzedRecipe, setAnalyzedRecipe] = useState([]);
    const [changedBlocks, setChangedBlocks] = useState({});
    // const [translationMap, setTranslationMap] = useState({});
    const [slotMap, setSlotMap] = useState("");
    const [heatStage, setHeatStage] = useState("pan");

    const timemap = {
        "stir": {
            "saute": 16,
            "mix": 30,
            "quick_saute": 22,
            "mix_liquid": 45,
            "mix_okra": 45,
            "rest": 4,
            "mix_through_start": 5,
            "mix_through_stop": 3,
            "mix_medium": 35,
            "mix_large": 41,
            "get_consistency": 20
        },
        "spice": {"dispense": 12, "position": 5, "rest": 2},
        "vegetable": {"dispense": 36},
        "stove": {"start": 3, "stop": 3, "heat": 2},
        "water": {"dispense": 20},
        "oil": {"dispense": 28},
    }

    const mixPreference = [
        "mix_liquid",
        "mix_large",
        "mix_medium",
        "quick_saute",
        "saute",
        "mix",
    ];

    const getMixParent = (block) => {
        for (const preference of mixPreference) {
            for (const line of block) {
                if (line.includes(preference)) 
                    return preference;
            }
        }
        return null;
    };

    
    const timecalculator = (commands) => {
        let totalTime = 0;        
        for(const command of commands){
            const cmdlist = command.split(" ")
            try {
                if (cmdlist[0] == "stove")
                    totalTime += parseInt(timemap["stove"][cmdlist[1].trim()])
                else if (cmdlist[0] == "stir")
                    totalTime += parseInt(timemap["stir"][cmdlist[1].trim()]) * parseInt(cmdlist[2].trim())
                else if (cmdlist[0] == "vegetable")
                    totalTime += parseInt(timemap["vegetable"][cmdlist[2].trim()])
                // else if (cmdlist[0] == "spice") {
                //     if (cmdlist[1].trim() in ["position", "rest"]) {
                //         return timemap["spice"][cmdlist[1].trim()]
                //     } else {
                //         return timemap["spice"][cmdlist[2].trim()] * int(cmdlist[3].trim())
                //     }
                // } else if (cmdlist[0] == "water")
                //     return timemap["water"][cmdlist[1].trim()] * int(cmdlist[2].trim()) / 100
                // else if (cmdlist[0] == "oil")
                //     return timemap["water"][cmdlist[1].trim()] * int(cmdlist[2].trim()) / 10
                else if (cmdlist[0] == "wait")
                    totalTime += parseInt(cmdlist[1].trim())
                // else if (cmdlist[0] == "set_temperature_timeout") {
                //     temp_time = int(cmdlist[1].trim())
                //     return temp_time
                // } else if (cmdlist[0] == "vegmap" || cmdlist[0] == "exhaust" || cmdlist[0] == "heat_till")
                //     return 1
                // else if (cmdlist[0] == "reset")
                //     return 10
                else
                    totalTime += 0
            } 
            catch (error) {
                console.log("Error in command: ", command, error)
            }
        }
        return totalTime
    }

    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        const reader = new FileReader();
        setRecipeContent("");
        reader.onload = (event) => {
            setRecipeContent(event.target.result);
            setRecipeName(file.name);
        };
        event.target.value = null;
        reader.readAsText(file);
    };

    const handleAnalyze = () => {
        const lines = recipeContent.split("\n");
        const analyzedLines = [];
        let currentParent = null;
        let currentHeat = 4;
        let currentBlock = [];
        let waitTimes = [];
        let parentFound = false;
        let localHeatStage = "pan";
        let oil_water_stage_flag = false;

        for (let index = 0; index < lines.length; index++) {
            const line = lines[index];

            if (line.includes("oil dispense")) {
                localHeatStage = "oil";
            }
            else if (line.includes("water dispense")) {
                localHeatStage = "water";
            }

            if(line.includes("vegetable")) {
                oil_water_stage_flag = true; //this flag maintains that the oil water stage is done
            }
            if (oil_water_stage_flag) {   //now from this step onwards we are in the vegetable stage
                localHeatStage = "";
            }

            // Determine previous and next lines for context
            const previousLine = index > 0 ? lines[index - 1] : null;
            const nextLine = index < lines.length - 1 ? lines[index + 1] : null;

            const translatedLine = translateLine(line, localHeatStage, previousLine, nextLine);
            // setTranslationMap(prev => ({ ...prev, [index]: translatedLine }));

            // Special case handling for the stir mix_through_start
            if (line.startsWith("stir mix_through_start") && 
                index + 2 < lines.length &&
                lines[index + 1].startsWith("wait") &&
                lines[index + 2] === "stir mix_through_stop 1 times") {
                
                if (currentBlock.length > 0) {
                    processBlock(analyzedLines, currentParent, currentBlock, currentHeat, waitTimes);
                    currentBlock = [];
                    waitTimes = [];
                }
                
                currentBlock.push(line, lines[index + 1], lines[index + 2]);
                const waitInterval = parseInt(lines[index + 1].split(' ')[1]);
                waitTimes.push(waitInterval);
                processBlock(analyzedLines, currentParent, currentBlock, currentHeat, waitTimes);
                currentBlock = [];
                waitTimes = [];
                
                // Skip the next two lines as they are part of the special block
                index += 2;
                continue;
            } 
            else if (line.includes("vegetable")) {
                if (currentBlock.length > 0) {
                    processBlock(analyzedLines, currentParent, currentBlock, currentHeat, waitTimes);
                    currentBlock = [];
                    waitTimes = [];
                }
                currentParent = line.split(" ")[1];
                parentFound = true;
                analyzedLines.push({ type: "non-block", line: line, translation: translatedLine });
            } 
            else if (line.includes("stove heat")) {
                if (currentBlock.length > 0) {
                    processBlock(analyzedLines, currentParent, currentBlock, currentHeat, waitTimes);
                    currentBlock = [];
                    waitTimes = [];
                }
                currentHeat = line.split(" ")[2];
                analyzedLines.push({ type: "non-block", line: line, translation: translatedLine });
            } 
            else if(line.startsWith("stir rest") && index >= lines.length - 3){
                analyzedLines.push({ type: "non-block", line: line, translation: "Finishing up" });
            } 
            else if (line.includes("stir") || line.includes("wait")) {    
                if (line.includes("wait")) {
                    const waitTime = parseInt(line.split(" ")[1]);
                    waitTimes.push(waitTime);

                    // Case where the max wait time is more than 5 times the min wait time
                    if (waitTimes.length > 1) {
                        const maxWait = Math.max(...waitTimes);
                        const minWait = Math.min(...waitTimes);
                        if (maxWait > 5 * minWait) {
                            waitTimes.pop();
                            processBlock(analyzedLines, currentParent, currentBlock, currentHeat, waitTimes);
                            currentBlock = [];
                            waitTimes = [];
                        }
                    }
                }
                currentBlock.push(line);
            } else {
                if (currentBlock.length > 0) {
                    processBlock(analyzedLines, currentParent, currentBlock, currentHeat, waitTimes);
                    currentBlock = [];
                    waitTimes = [];
                }
                analyzedLines.push({ type: "non-block", line: line, translation: translatedLine });
            }
        }

        if (currentBlock.length > 0) {
            processBlock(analyzedLines, currentParent, currentBlock, currentHeat, waitTimes);
        }

        setAnalyzedRecipe(analyzedLines);
        setHeatStage(localHeatStage);
    };

    const processBlock = (analyzedLines, parent, block, heat, waitTimes) => {
        let time = timecalculator(block);
        let mixParent = getMixParent(block);
        let waitPattern = analyzeWaitPattern(waitTimes);
        analyzedLines.push({
            parent: parent,
            block: block,
            currentHeat: heat,
            originalTime: time,
            time: time,
            mixParent: mixParent,
            waitPattern: waitPattern
        });
    };

    const analyzeWaitPattern = (waitTimes) => {
        if (waitTimes.length === 0) return { interval: 0, decay: 0 };

        const firstWait = waitTimes[0];
        const allSame = waitTimes.every(time => time === firstWait);

        if (allSame) {
            return { interval: firstWait, decay: 0 };
        } else {
            const decay = calculateDecay(waitTimes);
            return { interval: firstWait, decay: decay };
        }
    };

    const calculateDecay = (waitTimes) => {
        console.log(waitTimes)
        if (waitTimes.length < 2) return 0;

        let totalDecay = 0;
        for (let i = 1; i < waitTimes.length; i++) {
            if(waitTimes[i] > waitTimes[i - 1])
                return "-9999"  // if the wait time is increasing, then the decay is not defined
            totalDecay += (waitTimes[i - 1] - waitTimes[i]) / waitTimes[i - 1];
        }
        return Math.abs(totalDecay / (waitTimes.length - 1)) * 100;
    };

    const newWaitPattern = (block) => {
        console.log("block", block);

        let lines = [];
        let startInterval = block.waitPattern.interval;
        let decay = block.waitPattern.decay;
        let remainingTime = block.time;
        let currentInterval = startInterval;

        const mixTime = timemap["stir"][block.mixParent]; // Time taken for the mix command

        // Special handling for the stir mix_through_start block
        if (block.block.length === 3 && 
                block.block[0].startsWith("stir mix_through_start") && block.block[2] === "stir mix_through_stop 1 times") {
            lines.push(block.block[0]);
            lines.push(`wait ${block.time - 8} seconds`);
            lines.push(block.block[2]);
            return lines;
        }

        let waitTimes = [];

        while (remainingTime > 0) {
            // Add a mix command if there's enough time
            if (remainingTime >= mixTime) {
                lines.push(`stir ${block.mixParent} 1 times`);
                remainingTime -= mixTime;
            } else {
                break; // Exit if not enough time for another mix
            }

            // Add a wait command if there's enough time
            if (remainingTime >= currentInterval) {
                if (remainingTime - currentInterval < mixTime && remainingTime > 0) {
                    // If remaining time after wait is less than mix time, consolidate wait
                    waitTimes.push(remainingTime);
                    break;
                } else {
                    waitTimes.push(currentInterval);
                    remainingTime -= currentInterval;
                }
            } else {
                // If not enough time for another wait, add all remaining time
                if (remainingTime > 0)
                    waitTimes.push(remainingTime);
                break;
            }

            // Adjust the interval based on decay
            if (decay !== 0) {
                currentInterval = Math.max(1, Math.floor(currentInterval - (currentInterval * (decay / 100))));
            }
        }

        // Sort wait times in descending order
        waitTimes.sort((a, b) => b - a);

        // Interleave stir and sorted wait times
        let waitIndex = 0;
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].startsWith("stir") && waitIndex < waitTimes.length) {
                lines.splice(i + 1, 0, `wait ${waitTimes[waitIndex]} seconds`);
                waitIndex++;
                i++; // Skip the next index as we've just inserted a wait
            }
        }

        return lines;
    };

    const adjustTime = (index, adjustment) => {
        setAnalyzedRecipe(prevState => {
            const newState = [...prevState];
            const block = newState[index];
            if (adjustment === "addTime") {
                block.time += 30;
                setChangedBlocks(prev => ({ ...prev, [index]: newWaitPattern(analyzedRecipe[index])}));
            } else if (adjustment === "resetTime") {
                block.time = timecalculator(block.block);
                setChangedBlocks(prev => {
                    const { [index]: _, ...rest } = prev;
                    return rest;
                });
            } else if (adjustment === "subTime") {
                if(block.time - 30 < 0){
                    alert("Time cannot be less than 0")
                    return newState;
                }
                block.time = Math.max(0, block.time - 30);
                setChangedBlocks(prev => ({ ...prev, [index]: newWaitPattern(analyzedRecipe[index])}));
            }
            return newState;
        });
        
    };

    const make_slot_map = (line) => {
        let veggies_line  = line.replace("vegmap", "").trim();
        let veggies_list = veggies_line.split(",");
        let slot_map = {};
        for(let i = 0; i < veggies_list.length; i += 1){
            let veggie = veggies_list[i].split('=')[0].trim().toLowerCase();
            let slot = veggies_list[i].split('=')[1].trim();
            slot_map[veggie.toLowerCase()] = slot;
        }
        console.log("slot_map", slot_map)
        setSlotMap(slot_map);
    }

    const translateLine = (line, heatStage, previousLine, nextLine) => {
        if(line.startsWith("#")){
            return "";
        }
        if (line.startsWith("vegmap")) {
            make_slot_map(line);
            return "";
        } 
        else if (line.startsWith("stove start")) {
            return "Starting Stove and Setting stove to level 4";
        } 
        else if (line.startsWith("set_temperature_timeout") || line.startsWith("heat_till")) {
            return `Heating ${heatStage}`;
        } 
        else if (line.startsWith("oil dispense")) {
            const amount = line.split(" ")[2];
            return `Adding ${amount}mL Oil`;
        } 
        else if (line.startsWith("water dispense")) {
            const amount = line.split(" ")[2];
            return `Adding ${amount}mL water`;
        } 
        else if (line.startsWith("stove heat")) {
            const level = line.split(" ")[2];
            return `Setting heat to level ${level}`;
        } 
        // else if ((line.includes("spice") && line.includes("dispense")) 
        //             || line.startsWith("spice position") || line.startsWith("spice rest")) {
        //     let line_to_use = line;
        //     if (line.startsWith("spice rest") && previousLine) {
        //         line_to_use = previousLine;
        //     }
        //     else if (line.startsWith("spice position") && nextLine) {
        //         line_to_use = nextLine;
        //     }
        //     let ingredient = line_to_use.split(" ")[1].trim().toLowerCase();
        //     if (ingredient.endsWith("powder"))
        //         ingredient = ingredient.replace("powder", " powder");
        //     const amount = line_to_use.split(" ")[3];
        //     return `Adding ${amount} *¼ teaspoons of ${ingredient}`;
        // } 
        else if (line.startsWith("spice position") || line.startsWith("spice rest")) {
            return "";
        }
        else if (line.startsWith("spice") && line.includes("dispense")) {
            let ingredient = line.split(" ")[1].trim().toLowerCase();
            if (ingredient.endsWith("powder"))
                ingredient = ingredient.replace("powder", " powder");
            const amount = line.split(" ")[3];
            return `Adding ${amount} *¼ teaspoons of ${ingredient}`;
        }
        else if (line.startsWith("vegetable")) {
            const veggie = line.split(" ")[1].trim().toLowerCase();
            return `Adding slot ${slotMap[veggie.toLowerCase()] || "undefined"}`;
        } 
        else if (line.startsWith("stove stop")) {
            return "Finishing up";
        } 
        else if (line.startsWith("exhaust off")) {
            return "Finishing up";
        } 
        else {
            return line;
        }
    }

    useEffect(() => {
        handleAnalyze();
    }, [recipeContent]);

    return (
        <>  
        <Navbar />
        <div className="analyze-recipe-page">
            <div className='recipe-preview recipe-file-preview'>
                <FileInput onchange={handleFileSelect} name={recipeName} />
                <p>{recipeName}</p>
                
                <br />
                <textarea 
                    value={recipeContent} 
                    rows="10" 
                    onChange={(e) => setRecipeContent(e.target.value)}
                />
                <br />
            </div>
            
            {recipeContent.length > 0 &&    
                <div className="container">
                    <div className="user-recipe-column scrollable">
                        <h2>User Instructions</h2>
                        {analyzedRecipe.map((item, index) => (
                            <div key={index} className="recipe-row">
                                <div className="analysis-content">
                                    {item.type === "non-block" ? (
                                        (item.translation !== "" &&
                                            <p className="non-block-line">{item.translation}</p>
                                        ) 
                                        ) : (
                                            <div className="analysis-box">
                                                <h3>
                                                    Cook {item.parent?.charAt(0).toUpperCase() + item.parent?.slice(1)}
                                                    {item.time ? ` for ${item.time} seconds` : ""}
                                                </h3>
                                                <div className="adjust-time-btn-container">
                                                    <button 
                                                        className="adjust-time-btn"
                                                        onClick={() => adjustTime(index, "subTime")}>-30 secs</button>
                                                    <button 
                                                        className="adjust-time-btn"
                                                        onClick={() => adjustTime(index, "resetTime")}>Reset</button>
                                                    <button 
                                                        className="adjust-time-btn"
                                                        onClick={() => adjustTime(index, "addTime")}>+30 secs</button>
                                                </div>
                                            </div>
                                        )}
                                </div>
                            </div>
                        ))}
                    </div>


                    <div className="analyzed-recipe scrollable">
                        <div className="recipe-row">
                            <div className="original-column">
                                <h2>Original Machine Instructions</h2>
                            </div>
                            <div className="edited-machine-column">
                                <h2>Edited Machine Instructions</h2>
                            </div>
                        </div>
                        {analyzedRecipe.map((item, index) => (
                            <div key={index} className="recipe-row">
                                <div className="original-column">
                                    {item.type === "non-block" ? (
                                        <p className="non-block-line">{item.line}</p>
                                    ) : (
                                        <div className="recipe-block">
                                            <h3>
                                                Cook {item.parent?.charAt(0).toUpperCase() + item.parent?.slice(1)}
                                                {item.originalTime ? ` for ${item.originalTime} seconds` : ""}
                                                {item.mixParent ? ` using stir ${item.mixParent}` : ""}
                                                {item.waitPattern.interval ? ` in interval ${item.waitPattern.interval} seconds` : ""}
                                                {item.waitPattern.decay !== null ? ` and decay ${item.waitPattern.decay.toFixed(2)}%` : ""}
                                                {item.currentHeat ? ` at heat ${item.currentHeat}` : ""}
                                            </h3>
                                            <pre>{item.block.join("\n")}</pre>
                                            
                                        </div>
                                    )}
                                </div>
                                <div className="edited-machine-column">
                                    {item.type === "non-block" ? (
                                        <p className="non-block-line">{item.line}</p>
                                    ) : (
                                        <div className={`analysis-box ${changedBlocks[index] ? "edited-machine-block" : ""}`}>
                                            <h3>
                                                Cook {item.parent?.charAt(0).toUpperCase() + item.parent?.slice(1)}
                                                {item.time ? ` for ${item.time} seconds` : ""}
                                            </h3>
                                            {changedBlocks[index] && (
                                                <div>
                                                    <h3>{"\u00A0"}</h3>
                                                    <pre>{changedBlocks[index].join("\n")}</pre>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    
                </div>
            }
        </div>
        </>
    );
};

export default AnalyzeRecipe;

