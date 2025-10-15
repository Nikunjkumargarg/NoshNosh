import React from 'react';
import { useEffect, useState } from 'react';
import PhotoContainer from './PhotoContainer';
import Navbar from './Navbar';
import { API_BASE_URL, API_KEY } from '../data/constants';

const Recipes = () => {
    const [data, setData] = useState([]);
    const [carouselItems, setCarouselItems] = useState([]);
    const [publishedCount, setPublishedCount] = useState(0);
    const [unpublishedCount, setUnpublishedCount] = useState(0);

    const countPublishedAndUnpublished = (recipes) => {
        let published = 0;
        let unpublished = 0;
        recipes.forEach(recipe => {
            if (recipe.SK.startsWith('INFO')) {
                if (recipe.isPublished) {
                    published++;
                } else {
                    unpublished++;
                }
            }
        });
        setPublishedCount(published);
        setUnpublishedCount(unpublished);
    };


    const fetchData = () => {
        fetch(`${API_BASE_URL}/all-dishes/info`, {
            method:'GET',
            headers: {'x-api-key': API_KEY}
        })
        .then(res => res.json())
        .then(res => {
            setData(res);
            countPublishedAndUnpublished(res);
        })
        .catch(error => console.error('Error fetching recipes:', error));
    }

    const fetchCarouselData = () => {
        fetch(`${API_BASE_URL}/marketing-campaigns?CampaignId=1`, {
            method: 'GET',
            headers: { 'x-api-key': API_KEY }
        })
        .then(res => res.json())
        .then(res => {
            setCarouselItems(res[0].Data);
            console.log(res[0].Data);
        })
    }

    useEffect(()=> {
        fetchData();
        fetchCarouselData();
    }, []);

    return (
        <>
            <Navbar publishedCount={publishedCount} unpublishedCount={unpublishedCount} />
            <div className='container' style={{ marginTop: '30px'}}>
                {data.length === 0 ? (
                    <div className='loading-text'>Loading...</div>
                ) : (
                    <PhotoContainer data={data} carouselItems={carouselItems} refreshData={fetchData}/>
                )}
            </div>
        </>
    );
}

export default Recipes;