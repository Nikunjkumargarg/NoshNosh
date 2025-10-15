import React from "react";
import { Line } from "react-chartjs-2";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    TimeScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
} from "chart.js";
import "chartjs-adapter-date-fns";
import zoomPlugin from "chartjs-plugin-zoom";
import annotationPlugin from "chartjs-plugin-annotation";
import "../styles/Timeline.css";

ChartJS.register(
    CategoryScale,
    LinearScale,
    TimeScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    zoomPlugin,
    annotationPlugin
);

const LineChart = ({ tickets, installationDate, purchaseDate }) => {
    const chartRef = React.useRef(null);

    const allDates = tickets.flatMap((ticket) =>
        ticket.stages.flatMap((stage) => [stage.time])
    );
    const earliestDate = new Date(Math.min(...allDates) * 1000);
    const currentDate = new Date();
    const latestStageDate = new Date(Math.max(...allDates) * 1000);
    const latestDate = latestStageDate > currentDate ? latestStageDate : currentDate;

    const defaultDate = new Date("2024-01-01T00:00:00Z");
    const installation = installationDate === '-1' ? defaultDate : new Date(installationDate * 1000);
    const purchase = purchaseDate === '-1' ? defaultDate : new Date(purchaseDate * 1000);

    const backgroundDataset = {
        label: "Timeline",
        data: [
            { x: installation, y: 0 },
            // { x: purchase, y: 0 },
            { x: earliestDate, y: 0 },
            { x: latestDate, y: 0 },
        ],
        borderColor: "#008000",
        borderWidth: 1,
        pointRadius: 0,
        fill: false,
        stepped: true,
    };

    const colors = {
        service: "#FFFF00",
        diagnosis: "#0000FF",
        replacement: "#FF0000",
    };

    const stageDatasets = tickets.flatMap((ticket) =>
        ticket.stages.map((stage, index) => {
            const nextStage = ticket.stages[index + 1];
            const endTime = nextStage
                ? new Date(nextStage.time * 1000)
                : new Date(
                      ticket.closedOn ? ticket.closedOn * 1000 : currentDate
                  );

            const isOngoing = !ticket.closedOn && !nextStage;
            return {
                label: `Ticket ${ticket.ticketNumber} - ${stage.team}`,
                data: [
                    { x: new Date(stage.time * 1000), y: 0 },
                    { x: endTime, y: 0 },
                ],
                borderColor: colors[stage.team],
                backgroundColor: colors[stage.team],
                borderWidth: isOngoing ? 2 : 4,
                borderDash: isOngoing ? [5, 5] : [],
                pointRadius: isOngoing ? 4 : 8,
                pointHoverRadius: isOngoing ? 4 : 7,
                stepped: true,
            };
        })
    );

    const datasets = [backgroundDataset, ...stageDatasets];

    const annotations = tickets.flatMap((ticket) =>
        ticket.stages.map((stage, index) => {
            const nextStage = ticket.stages[index + 1];
            const endTime = nextStage
                ? new Date(nextStage.time * 1000)
                : new Date(
                      ticket.closedOn ? ticket.closedOn * 1000 : latestDate
                  );
  
            const duration = (endTime - new Date(stage.time * 1000)) / (1000 * 60 * 60 * 24);
            const isOngoing = !ticket.closedOn && !nextStage;
            return {
                type: "label",
                xValue: (new Date(stage.time * 1000).getTime() + endTime.getTime()) / 2,
                yValue: 0.5,
                content: (isOngoing ? `Ongoing - ` : '') + ((Math.round(duration) <= 1) ? `${Math.round(duration)} day`: `${Math.round(duration)} days`),
                font: {
                    size: 15,
                    weight: 'bold'
                },
                color: "black",
                textAlign: 'center',
                position: 'center'
            };
        })
    );

    const options = {
        onClick: (event, elements) => {
            // if (elements.length > 0) {
            //   handlePointClick(elements);
            // }
        },
        scales: {
            x: {
                type: "time",
                time: {
                    unit: "day",
                },
                title: {
                    display: true,
                    text: "Date",
                },
                grid: {
                    display: false,
                },
                min: installation - 24 * 60 * 60 * 1000      //change to purchase
            },
            y: {
                display: false,
            },
        },
        layout: {
            // padding: {
            //     left: 50,
            //     right: 50,
                // top: 50,
                // bottom: 20,
            // },
        },
        responsive: true,
        elements: {
            line: {
                tension: 0,
            },
        },
        plugins: {
            legend: {
                display: false,
            },
            tooltip: {
                enabled: true,
                callbacks: {
                    label: function(context) {
                        const label = context.dataset.label || '';
                        if (context.raw.x instanceof Date) {
                            return `${label}: ${context.raw.x.toLocaleDateString()}`;
                        }
                        return label;
                    }
                }
            },
            zoom: {
                pan: {
                    enabled: true,
                    mode: "x",
                },
                zoom: {
                    wheel: {
                        enabled: true,
                    },
                    pinch: {
                        enabled: true,
                    },
                    mode: "x",
                },
            },
            annotation: {
                annotations: {
                    ...annotations,
                    installation: {
                        type: 'polygon',
                        sides: 5,
                        xValue: installation.getTime(),
                        yValue: 0,
                        backgroundColor: 'green',
                        radius: 15,
                        borderColor: 'black',
                        borderWidth: 1,
                    },
                    label1: {
                        type: 'label',
                        xValue: installation,
                        yValue: 0.5,
                        content: installationDate === '-1' 
                            ? ['Installation Date Missing', 'Default: 01/01/2024']
                            : ['Installation', `${installation.toLocaleDateString('en-GB')}`],
                        font: {
                            size: 12,
                            weight: 'bold'
                        }
                    },
                    // purchase: {
                    //     type: 'polygon',
                    //     sides: 5,
                    //     xValue: purchase,
                    //     yValue: 0,
                    //     backgroundColor: 'red',
                    //     radius: 15,
                    //     borderColor: 'black',
                    //     borderWidth: 1,
                    // },
                    // label2: {
                    //     type: 'label',
                    //     xValue: purchase,
                    //     yValue: 0.5,
                    //     content: ['Purchase', `${purchase.toLocaleDateString('en-GB')}`],
                    //     font: {
                    //         size: 12,
                    //         weight: 'bold'
                    //     }
                    // },
                }
            }
        },
    };

    const handleResetZoom = () => {
        if (chartRef.current) {
            chartRef.current.resetZoom();
        }
    };

    return (
        <>
            <div className="linechart-container">
                <Line
                    ref={chartRef}
                    data={{ datasets }}
                    options={options}
                    className="linechart"
                />

                <div className="button-tray">
                    <button onClick={handleResetZoom} className="reset-zoom">
                        Reset Zoom
                    </button>
                </div>
            </div>
        </>
    );
};

export default LineChart;
