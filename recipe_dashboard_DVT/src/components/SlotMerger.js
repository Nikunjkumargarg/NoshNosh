import React, { useState, useEffect } from "react";
import "../styles/SlotMerger.css";

const SlotMerger = ({ slots, onMergeChange, initialMergedSlots = [] }) => {
    const [mergedSlots, setMergedSlots] = useState(initialMergedSlots);
    const [availableSlots, setAvailableSlots] = useState([]);

    useEffect(() => {
        const slotNumbers = [...new Set(slots.map((slot) => slot.Slot).filter((slot) => slot !== ""))];
        setAvailableSlots(slotNumbers.sort((a, b) => parseInt(a) - parseInt(b)));
    }, [slots]);

    const handleAddGroup = () => {
      if (mergedSlots.length > 0) {
        if (mergedSlots[mergedSlots.length-1].length < 2) {
          alert("Please add at least 2 slots to the last group before adding a new one.");
          return;
        }
      }
      setMergedSlots((prev) => [...prev, []]);
    };

    const handleRemoveGroup = (groupIndex) => {
        setMergedSlots((prev) => prev.filter((_, index) => index !== groupIndex));
    };

    const handleAddSlotToGroup = (groupIndex, slotNumber) => {
        if (!validateSlotAssignment(slotNumber, groupIndex)) {
            alert(`Slot ${slotNumber} is already assigned to another group. Each slot can only be in one group.`);
            return;
        }

        setMergedSlots((prev) => {
            const newMergedSlots = [...prev];
            if (!newMergedSlots[groupIndex].includes(slotNumber)) {
                newMergedSlots[groupIndex] = [...newMergedSlots[groupIndex], slotNumber];
            }
            return newMergedSlots;
        });
    };

    const handleRemoveSlotFromGroup = (groupIndex, slotNumber) => {
        setMergedSlots((prev) => {
            const newMergedSlots = [...prev];
            newMergedSlots[groupIndex] = newMergedSlots[groupIndex].filter((slot) => slot !== slotNumber);
            return newMergedSlots;
        });
    };

    const getAvailableSlotsForGroup = (groupIndex) => {
        const usedSlots = mergedSlots.flat();
        return availableSlots.filter((slot) => !usedSlots.includes(slot) || mergedSlots[groupIndex].includes(slot));
    };

    const validateSlotAssignment = (slotNumber, groupIndex) => {
        // Check if slot is already in another group
        for (let i = 0; i < mergedSlots.length; i++) {
            if (i !== groupIndex && mergedSlots[i].includes(slotNumber)) {
                return false;
            }
        }
        return true;
    };

    useEffect(() => {
        onMergeChange(mergedSlots);
    }, [mergedSlots, onMergeChange]);

    useEffect(() => {
        if (initialMergedSlots && initialMergedSlots.length > 0) {
            setMergedSlots(initialMergedSlots);
        }
    }, [initialMergedSlots]);

    return (
        <div className="slot-merger">
            <div className="slot-merger-header">
                <h4>Merge Slots</h4>
                <button type="button" className="add-group-btn" onClick={handleAddGroup}>
                    Add Group
                </button>
            </div>

            <div className="available-slots">
                <p>
                    <strong>Available Slots:</strong>
                </p>
                <div className="slot-status">
                    {availableSlots.map((slotNumber) => (
                        <span key={slotNumber} className={`slot-indicator ${mergedSlots.flat().includes(slotNumber) ? "used" : "available"}`}>
                            Slot {slotNumber}
                        </span>
                    ))}
                </div>
            </div>

            {mergedSlots.length === 0 && (
                <div className="no-groups">
                    <p>No merged groups. Click "Add Group" to start merging slots.</p>
                </div>
            )}

            {mergedSlots.map((group, groupIndex) => (
                <div key={groupIndex} className="merge-group">
                    <div className="group-header">
                        <h5>Group {groupIndex + 1}</h5>
                        <button type="button" className="remove-group-btn" onClick={() => handleRemoveGroup(groupIndex)}>
                            Remove Group
                        </button>
                    </div>

                    <div className="group-slots">
                        <div className="selected-slots">
                            <label>Selected Slots:</label>
                            {group.length === 0 ? (
                                <p className="no-slots">No slots selected</p>
                            ) : (
                                <div className="slot-tags">
                                    {group.map((slotNumber) => (
                                        <span key={slotNumber} className="slot-tag">
                                            <span>Slot {slotNumber}</span>
                                            <button type="button" className="remove-slot-btn" onClick={() => handleRemoveSlotFromGroup(groupIndex, slotNumber)}>
                                                ×
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="add-slot-section">
                            <label>Add Slot:</label>
                            <select
                                className="slot-select"
                                onChange={(e) => {
                                    if (e.target.value) {
                                        handleAddSlotToGroup(groupIndex, e.target.value);
                                        e.target.value = "";
                                    }
                                }}
                                defaultValue=""
                            >
                                <option value="">Select a slot</option>
                                {getAvailableSlotsForGroup(groupIndex).map((slotNumber) => (
                                    <option key={slotNumber} value={slotNumber}>
                                        Slot {slotNumber} {mergedSlots.flat().includes(slotNumber) ? "(Used)" : ""}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            ))}

            {mergedSlots.length > 0 && (
                <div className="merge-summary">
                    <h5>Merge Summary:</h5>
                    <div className="summary-content">
                        {mergedSlots.map((group, index) => (
                            <div key={index} className="summary-group">
                                <strong>Group {index + 1}:</strong> [{group.join("")}]
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SlotMerger;
