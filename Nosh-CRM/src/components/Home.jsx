import React, { useMemo ,useState } from 'react';
import { useTable } from 'react-table';
import '../styles/Home.css';
import { BURNT_COOKINGS_COLUMNS, ERROR_COOKINGS_COLUMNS } from '../constants/tableConfig';
import SearchBar from './SearchBar';
import { Link } from "react-router-dom";
import Spinner from './Spinner';

const Home = ({ cookings }) => {
    const burntcookings = useMemo(() => cookings.filter(cooking => cooking.cookingAbort === 'burnt'), [cookings]);
    const cookingsWithErrors = useMemo(() => cookings.filter(cooking => cooking.cookingError), [cookings]);

    const burntColumns = useMemo(() => BURNT_COOKINGS_COLUMNS, []);
    const errorColumns = useMemo(() => ERROR_COOKINGS_COLUMNS, []);

    const burntTableInstance = useTable({ columns: burntColumns, data: burntcookings });
    const errorTableInstance = useTable({ columns: errorColumns, data: cookingsWithErrors });

    return (
        <>
            <SearchBar/>
            {cookings.length>0 ?
                <div className="tables-container">
                    <div className="table-wrapper">
                        <h2>Cookings with Errors</h2>
                        <table {...errorTableInstance.getTableProps()} className="home-page-table">
                            <thead>
                                {errorTableInstance.headerGroups.map(headerGroup => (
                                    <tr {...headerGroup.getHeaderGroupProps()}>
                                        {headerGroup.headers.map(column => (
                                            <th {...column.getHeaderProps()}
                                                style={{width: column.width ? column.width : 'auto'}}
                                            >
                                                {column.render('Header')}
                                            </th>
                                        ))}
                                    </tr>
                                ))}
                            </thead>
                            <tbody {...errorTableInstance.getTableBodyProps()}>
                                {errorTableInstance.rows.map(row => {
                                    errorTableInstance.prepareRow(row);
                                    return (
                                        <tr {...row.getRowProps()}>
                                            {row.cells.map(cell => {
                                                if (cell.column.id === 'username'){
                                                    // console.log(row.original)
                                                    let { userId, deviceId } = row.original;
                                                    userId = userId.split('#')[1]
                                                    return (
                                                        <td {...cell.getCellProps()} className='cell-data'>
                                                            <Link to={`/devices/${deviceId}/${userId}`}>
                                                                {cell.render('Cell')}
                                                            </Link>
                                                        </td>
                                                    );
                                                }
                                                return <td {...cell.getCellProps()} className='cell-data'>{cell.render('Cell')}</td>;
                                            })}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>


                    <div className="table-wrapper">
                        <h2>Burnt Cookings</h2>
                        <table {...burntTableInstance.getTableProps()} className="home-page-table">
                            <thead>
                                {burntTableInstance.headerGroups.map(headerGroup => (
                                    <tr {...headerGroup.getHeaderGroupProps()}>
                                        {headerGroup.headers.map(column => (
                                            <th {...column.getHeaderProps()}
                                                style={{width: column.width ? column.width : 'auto'}}
                                            >
                                                {column.render('Header')}
                                            </th>
                                        ))}
                                    </tr>
                                ))}
                            </thead>
                            <tbody {...burntTableInstance.getTableBodyProps()}>
                                {burntTableInstance.rows.map(row => {
                                    burntTableInstance.prepareRow(row);
                                    return (
                                        <tr {...row.getRowProps()}>
                                            {row.cells.map(cell => {
                                                if (cell.column.id === 'username'){
                                                    // console.log(row.original)
                                                    let { userId, deviceId } = row.original;
                                                    userId = userId.split('#')[1]
                                                    return (
                                                        <td {...cell.getCellProps()} className='cell-data'>
                                                            <Link to={`/devices/${deviceId}/${userId}`}>
                                                                {cell.render('Cell')}
                                                            </Link>
                                                        </td>
                                                    );
                                                }
                                                return <td {...cell.getCellProps()} className='cell-data'>{cell.render('Cell')}</td>;
                                            })}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
                :
                <Spinner/>            
            }
        </>
    );
};

export default Home;
