const Allergen = (props) => {
  const { name, selected, onclick } = props;
  const classNames = selected ? 'allergenbox selected' : 'allergenbox unselected';

  return (
    <div 
      className={classNames} 
      id={`allergen#${name}`} 
      onClick={onclick}
    >
      {name}
    </div>
  );
};

export default Allergen;
