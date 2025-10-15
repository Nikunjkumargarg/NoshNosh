import React from "react";
import "../styles/Cookings.css";

const ColumnFilter = ({ column: { Header, filterValue, setFilter } }) => {
    return (
        <div className="column-filter">
            <input
                value={filterValue || ""}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setFilter(e.target.value || undefined)}
                placeholder={`Search ${Header.toLowerCase()}`}
            />
        </div>
    );
};

export default ColumnFilter;
