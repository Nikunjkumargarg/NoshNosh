import React, { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

const ServiceCostAnalysis = ({ tickets, onClose }) => {
    const monthlyData = useMemo(() => {
        const monthlyCosts = {};
        // Add service costs from tickets
        tickets.forEach(ticket => {
            if (ticket?.totalServiceCost > 0) {
                const closeDate = new Date(parseInt(ticket.openedOn) * 1000);
                const monthYear = `${closeDate.getFullYear()}-${String(closeDate.getMonth() + 1).padStart(2, '0')}`;
                
                if (!monthlyCosts[monthYear]) {
                    monthlyCosts[monthYear] = 0;
                }
                monthlyCosts[monthYear] += ticket.totalServiceCost;
            }
        });

        // Generate all months from June 2025 to current month
        const startDate = new Date(2025, 1, 1);
        const currentDate = new Date();
        const allMonths = [];
        
        let currentMonth = new Date(startDate);
        while (currentMonth <= currentDate) {
            const monthYear = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`;
            allMonths.push(monthYear);
            
            // Move to next month
            currentMonth.setMonth(currentMonth.getMonth() + 1);
        }

        // Create data with zeros for months without service
        const labels = allMonths.map(month => {
            const [year, monthNum] = month.split('-');
            const date = new Date(parseInt(year), parseInt(monthNum) - 1);
            return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        });
        
        const data = allMonths.map(month => monthlyCosts[month] || 0);
        
        // Count months that actually have service costs
        const totalMonths = data.filter(cost => cost > 0).length;
        
        return { labels, data, totalMonths };
    }, [tickets]);

    const chartData = {
        labels: monthlyData.labels,
        datasets: [
            {
                label: 'Service Cost (₹)',
                data: monthlyData.data,
                backgroundColor: 'rgba(255, 88, 39, 0.8)',
                borderColor: 'rgba(255, 88, 39, 1)',
                borderWidth: 1,
            },
        ],
    };

    const options = {
        responsive: true,
        plugins: {
            legend: {
                position: 'top',
            },
            title: {
                display: true,
                text: 'Monthly Service Costs',
                font: {
                    size: 16,
                    weight: 'bold'
                }
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                title: {
                    display: true,
                    text: 'Cost (₹)'
                }
            },
            x: {
                title: {
                    display: true,
                    text: 'Month'
                }
            }
        },
    };

    const totalCost = monthlyData.data.reduce((sum, cost) => sum + cost, 0);
    const averageCost = totalCost / monthlyData.totalMonths || 0;

    return (
        <div className="popup-overlay">
            <div className="popup-form" style={{ maxWidth: '800px', maxHeight: '800px', overflow: 'auto' }}>
                <button className="close-button" onClick={onClose}>×</button>
                <h2>Service Cost Analysis</h2>
                
                <div style={{ marginBottom: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                        <div>
                            <strong>Total Cost:</strong> ₹{totalCost.toFixed(2)}
                        </div>
                        <div>
                            <strong>Average Monthly Cost:</strong> ₹{averageCost.toFixed(2)}
                        </div>
                        <div>
                            <strong>Months with Service:</strong> {monthlyData.totalMonths}
                        </div>
                    </div>
                </div>

                {monthlyData.data.length > 0 ? (
                    <div>
                        <Bar data={chartData} options={options} />
                    </div>
                ) : (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                        No service cost data available
                    </div>
                )}
            </div>
        </div>
    );
};

export default ServiceCostAnalysis; 