import ColumnFilter from "../components/ColumnFilter"

export const COLUMNS = [
    {
        Header: "User",
        accessor: "username",
        Filter: ColumnFilter
    },
    {
        Header: "NoshID",
        accessor: "deviceId",
        Filter: ColumnFilter
    },
    {
        Header: "Dish Cooked",
        accessor: "dishname",
        Filter: ColumnFilter
    },
    {
        Header: "Date",
        accessor: "date",
        Filter: ColumnFilter
    },
    {
        Header: "Time",
        accessor: "time",
        Filter: ColumnFilter
    },
    {
        Header: "Error",
        accessor: "cookingError",
        Filter: ColumnFilter
    },
    {
        Header: "Abort Reason",
        accessor: "cookingAbort",
        Filter: ColumnFilter
    }, 
    {
        Header: "Serving",
        accessor: "portion",
        Filter: ColumnFilter,
        disableFilters:true
    },
    {
        Header: "Completed",
        accessor: "isCompleted",
        Cell: ({ value }) => (value ? 'Yes' : 'No'),
        Filter: ColumnFilter,
        disableFilters:true
    },
    {
        Header: "Failed",
        accessor: "isFailed",
        // Cell: ({ value }) => (value === 'true' ? 'Yes' : 'No'),
        Filter: ColumnFilter,
        disableFilters:true
    }
]

export const BURNT_COOKINGS_COLUMNS = [
    {
        Header: 'User',
        accessor: 'username',
    },
    {
        Header: 'Dish',
        accessor: 'dishname',
    }, 
    {
        Header: 'Date',
        accessor: 'date',
        width: '70px',
    },
    {
        Header: 'Time',
        accessor: 'time',
        width: '70px',
    },
   
    {
        Header: 'Error',
        accessor: 'cookingAbort',
        width: '70px',
    },
]


export const ERROR_COOKINGS_COLUMNS = [
    {
        Header: 'User',
        accessor: 'username',
        width: '100px',
    },
    {
        Header: 'Dish',
        accessor: 'dishname',
        width: '150px',
    },
    {
        Header: 'Date',
        accessor: 'date',
        width: '70px',
    },
    {
        Header: 'Time',
        accessor: 'time',
        width: '70px',
    },
    {
        Header: 'Error',
        accessor: 'cookingError',
        // width: '500',
    },
]

export const DEVICE_COLUMNS = [
    {
        Header: "Date",
        accessor: "date",
        Filter: ColumnFilter
    },
    {
        Header: "Time",
        accessor: "time",
        Filter: ColumnFilter
    },
    {
        Header: "Dish Cooked",
        accessor: "dishname",
        Filter: ColumnFilter
    },
    {
        Header: "Error",
        accessor: "cookingError",
        Filter: ColumnFilter
    },
    {
        Header: "Abort Reason",
        accessor: "cookingAbort",
        Filter: ColumnFilter
    }, 
    {
        Header: "Serving",
        accessor: "portion",
        Filter: ColumnFilter,
        disableFilters:true
    },
    {
        Header: "Completed",
        accessor: "isCompleted",
        Cell: ({ value }) => (value ? '✔️' : '❌'),
        Filter: ColumnFilter,
        disableFilters:true
    },
    {
        Header: "Failed",
        accessor: "isFailed",
        // Cell: ({ value }) => (value.toString() === 'true' ? '✔️' : '❌'),
        Filter: ColumnFilter,
        disableFilters:true
    }
]

export const TICKET_COLUMNS = [
    {
        Header: "Ticket Number",
        accessor: "ticketNumber",
    },
    {
        Header: "Currently Assigned to",
        accessor: "currentStage",
    },
    {
        Header: "Opened By",
        accessor: "openedBy",
    },
    {
        Header: "Created On",
        accessor: "openedOn",
        Cell: ({ value }) => (new Date(value*1000).toLocaleString("en-GB")),
    },
    // {
    //     Header: 'Current Stage',
    //     accessor: 'currentStage',
    // },
    {
        Header: 'Stages',
        accessor: 'stages',
        Cell: ({ value }) => 
            (
            <div style={{ width: '600px'}}>
                {value.map(stage => (
                <div key={stage.time}>
                    {stage.team} ({new Date(stage.time * 1000).toLocaleString('en-GB')})
                    <div style={{ height: '0.5em' }}></div>
                    Details: {stage?.reason || "No details"}
                </div>
                ))}
            </div>
            )
          ,
    },
    {
        Header: "Closed On",
        accessor: "closedOn",
        Cell: ({ value }) => (value ? new Date(value*1000).toLocaleString("en-GB") : '')
    },
    {
        Header: "Service Cost (Rs.)",
        accessor: "totalServiceCost",
        Cell: ({ value }) => (value ? value.toFixed(2) : '')
    },
]

export const OPEN_TICKET_COLUMNS = [
    {
        Header: "Ticket Number",
        accessor: "ticketNumber",
    },
    {
        Header: "Currently Assigned to",
        accessor: "currentStage",
    },
    {
        Header: "Opened By",
        accessor: "openedBy",
    },
    {
        Header: "Created On",
        accessor: "openedOn",
        Cell: ({ value }) => (new Date(value*1000).toLocaleString("en-GB")),
    },
    {
        Header: 'Stages',
        accessor: 'stages',
        Cell: ({ value }) => 
            (
            <div style={{ width: '600px'}}>
                {value.map(stage => (
                <div key={stage.time}>
                    {stage.team} ({new Date(stage.time * 1000).toLocaleString('en-GB')})
                    <div style={{ height: '0.5em' }}></div>
                    Details: {stage?.reason || "No details"}
                </div>
                ))}
            </div>
            )
          ,
    },
]

export const SERVICE_TICKETS_COLUMNS = [
    {
        Header: "Ticket Number",
        accessor: "ticketNumber",
    },
    {
        Header: "Opened By",
        accessor: "openedBy",
    },
    {
        Header: "Created On",
        accessor: "openedOn",
        Cell: ({ value }) => (new Date(value*1000).toLocaleString("en-GB")),
    },
    {
        Header: "Service Reason",
        accessor: "serviceReason",
        Cell: ({ row }) => {
            const stages = row.original.stages;
            if (stages && stages.length > 0) {
                return stages[stages.length - 1].reason;
            }
            return 'N/A';
        }
    },
    {
        Header: "Name",
        accessor: "userData.FullName",
    },
    {
        Header: "Phone",
        accessor: "userData.LoginID",
    },
    {
        Header: "NoshID",
        accessor: "userData.NoshID",
    },
    {
        Header: 'Stages',
        accessor: 'stages',
        Cell: ({ value }) => (
            <>
                {value.map(stage => (
                    <div key={stage.time}>
                        {stage.team} ({new Date(stage.time * 1000).toLocaleString('en-GB')})
                    </div>
                ))}
            </>
        ),
    },
    {
        Header: 'Open Days',
        accessor: 'openDays',
        Cell: ({ row }) => {
            const stages = row.original.stages;
            if (stages && stages.length > 0) {
                const lastStageTime = stages[stages.length - 1].time;
                const lastStageDate = new Date(lastStageTime * 1000);
                const today = new Date();
                const diffTime = Math.abs(today - lastStageDate);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return `${diffDays} days`;
            }
            return 'N/A';
        },
    },
]

export const REPLACEMENT_TICKETS_COLUMNS = [
    {
        Header: 'Ticket Number',
        accessor: 'ticketNumber'
    },
    {
        Header: 'Reason',
        accessor: 'stages',
        Cell: ({ value }) => {
            if (value && value.length > 0) {
                return value[value.length - 1].reason
            }
        }
    },
    {
        Header: 'Opened On',
        accessor: 'openedOn',
        Cell: ({ value }) => (new Date(value*1000).toLocaleString("en-GB")),
    },
    {
        Header: "Name",
        accessor: "userData.FullName",
    },
    {
        Header: "Phone",
        accessor: "userData.LoginID",
    },
    {
        Header: "NoshID",
        accessor: "userData.NoshID",
    },
];


export const DIAGNOSIS_TICKETS_COLUMNS = [
    {
        Header: "Ticket Number",
        accessor: "ticketNumber",
    },
    {
        Header: "Opened By",
        accessor: "openedBy",
    },
    {
        Header: "Created On",
        accessor: "openedOn",
        Cell: ({ value }) => (new Date(value*1000).toLocaleString("en-GB")),
    },
    {
        Header: "Name",
        accessor: "userData.Username",
    },
    {
        Header: "Phone",
        accessor: "userData.LoginID",
    },
    {
        Header: "NoshID",
        accessor: "userData.NoshID",
    },
    {
        Header: "Diagnosis Reason",
        accessor: "diagnosisReason",
        Cell: ({ row }) => {
            const stages = row.original.stages;
            if (stages && stages.length > 0) {
                return stages[stages.length - 1].reason;
            }
            return 'N/A';
        }
    },
    {
        Header: 'Stages',
        accessor: 'stages',
        Cell: ({ value }) => (
            <>
                {value.map(stage => (
                    <div key={stage.time}>
                        {stage.team} ({new Date(stage.time * 1000).toLocaleString('en-GB')})
                    </div>
                ))}
            </>
        ),
    },
    {
        Header: 'Open Days',
        accessor: 'openDays',
        Cell: ({ row }) => {
            const stages = row.original.stages;
            if (stages && stages.length > 0) {
                const lastStageTime = stages[stages.length - 1].time;
                const lastStageDate = new Date(lastStageTime * 1000);
                const today = new Date();
                const diffTime = Math.abs(today - lastStageDate);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return `${diffDays} days`;
            }
            return 'N/A';
        },
    },
]
