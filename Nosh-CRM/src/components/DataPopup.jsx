import React, { useState, useEffect } from 'react';
import Plotly from 'plotly.js-basic-dist';
import createPlotlyComponent from 'react-plotly.js/factory';
import Modal from 'react-modal';

const Plot = createPlotlyComponent(Plotly);

Modal.setAppElement('#root'); // Set the root element for the modal

const DataPopup = ({ isOpen, onClose, lines }) => {
    const [waterDispense, setWaterDispense] = useState([]);
    const [vegDispense, setVegDispense] = useState([]);
    const [tempData, setTempData] = useState([]);

    const processPlotData = (lines) => {
        const datePattern = /^\d{4}-\d{2}-\d{2}/;
        const waterData = [];
        const vegData = [];
        const tempData = [];
        let index_0, lineIndex = 0;

        
        for (lineIndex = 0; lineIndex < lines.length; lineIndex++) {
            try {
                let line = lines[lineIndex];
                if (line.trim() === '' || !(datePattern.test(line) || datePattern.test(lines[lineIndex - 1]))) {
                    continue;
                }

                let isTempFlag = false;
                if (line.trim() !== '' && lineIndex + 1 < lines.length && lines[lineIndex + 1].includes('$TEMP: ')) {
                    isTempFlag = true;
                }

                let splitLine = line.toString().split('     ');
                let message = splitLine[1];
                let timestampTxt = splitLine[0].split(' ')[1];
                let timestampLst = timestampTxt.split(':');
                let timestamp = parseInt(timestampLst[0]) * 3600 * 1000 + parseInt(timestampLst[1]) * 60 * 1000 + parseFloat(timestampLst[2]) * 1000;

                if (lineIndex === 0) {
                    index_0 = timestamp;
                }

                if (line.includes('running water dispense')) {
                    waterData.push({ timestamp: Math.floor((timestamp - index_0) / 60000), message: message });
                }
                if (line.includes('running vegetable')) {
                    vegData.push({ timestamp: Math.floor((timestamp - index_0) / 60000), message: message });
                }
                if (isTempFlag && lineIndex + 1 < lines.length && lines[lineIndex + 1].includes('$TEMP: ')) {
                    const tempValue = parseInt(lines[lineIndex + 1].split('$TEMP: ')[1]);
                    tempData.push({ timestamp: Math.floor((timestamp - index_0) / 60000), message: tempValue });
                    lineIndex++;
                }
            } catch (error) {
                console.error('Error processing line at index', lineIndex, ':', error);
                console.error('Problematic line:', lines[lineIndex]);
            }
        }

        return { waterData, vegData, tempData };
    };

    useEffect(() => {
        if (lines) {
            const { waterData, vegData, tempData } = processPlotData(lines);
            setWaterDispense(waterData);
            setVegDispense(vegData);
            setTempData(tempData);
        }
    }, [lines]);

    const plotData = [
        {
            x: tempData.map(entry => entry.timestamp),
            y: tempData.map(entry => entry.message),
            mode: 'lines+markers',
            marker: { color: 'black' },
        },
        {
            x: tempData.map(entry => entry.timestamp),
            y: new Array(tempData.length).fill(200),
            mode: 'lines',
            line: {
                color: 'red',
                width: 2,
            },
            name: 'PEAK',
        },
    ];

    const shapes = [
        ...waterDispense.map(entry => ({
            type: 'line',
            x0: entry.timestamp,
            x1: entry.timestamp,
            y0: 0,
            y1: 1,
            xref: 'x',
            yref: 'paper',
            line: {
                color: 'blue',
                width: 3,
            },
            label: {
                text: entry.message,
                font: { size: 11, color: 'green' },
                yanchor: 'bottom',
            },
        })),
        ...vegDispense.map(entry => ({
            type: 'line',
            x0: entry.timestamp + 0.05,
            x1: entry.timestamp + 0.05,
            y0: 0,
            y1: 1,
            xref: 'x',
            yref: 'paper',
            line: {
                color: 'yellow',
                width: 3,
            },
            label: {
                text: entry.message,
                font: { size: 11, color: 'green' },
                yanchor: 'top',
            },
        })),
    ];

    const layout = {
        title: 'Temperature Data Plot',
        width: 1400,
        height: 700,
        xaxis: {
            title: 'Timestamp',
            showgrid: true,
            showline: true,
            mirror: 'ticks',
            gridcolor: '#bdbdbd',
            gridwidth: 2,
            linecolor: '#636363',
            linewidth: 5,
        },
        yaxis: {
            range: [0, 220],
            title: 'Temperature Value',
            showgrid: true,
            showline: true,
            mirror: 'ticks',
            gridcolor: '#bdbdbd',
            gridwidth: 2,
            linecolor: '#636363',
            linewidth: 5,
        },
        shapes: shapes,
    };

    return (
        <Modal isOpen={isOpen} onRequestClose={onClose} style={{ overlay: { zIndex: 2000 }, content: { zIndex: 2000 } }}>
            <div>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <button onClick={onClose} className='table-button'>Close</button>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <Plot data={plotData} layout={layout} />
                </div>
            </div>
        </Modal>
    );
};

export default DataPopup;
