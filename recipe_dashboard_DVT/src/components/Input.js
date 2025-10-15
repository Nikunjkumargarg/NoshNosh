import { IS_ADMIN } from '../data/constants';

const Input = (props) => {
  // const isDisabled = props.hasOwnProperty('disabled');
  const isDisabled = !IS_ADMIN;

  return (
    <div>
      <label>{props.label}</label><br/>
      <input
        type="text"
        name={props.name}
        value={props.value}
        className='input'
        required
        onChange={props.change}
        readOnly={isDisabled}
      />
    </div>
  );
}

export default Input;