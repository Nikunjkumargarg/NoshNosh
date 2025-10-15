import SearchBar from "./SearchBar";

const MessageBox = ({ type, message }) => (
    <>
        <SearchBar />
        <div className="error-box-wrapper">
            <div className={`error-box ${type}`}>
                <p>{message}</p>
            </div>
        </div>
    </>
);

export default MessageBox;