import { useState } from 'react';

export default function PhotoGallery({ images, onDelete }) {
  const [selected, setSelected] = useState(0);

  if (images.length === 0) {
    return <div className="no-photo"><i className="fa fa-image"></i> Nuk ka fotografi.</div>;
  }

  const current = images[Math.min(selected, images.length - 1)];

  return (
    <div className="gallery">
      <img className="gallery-main" src={'/uploads/apartments/' + current.fileName} alt="Fotografia e banesës" />
      <div className="gallery-thumbs">
        {images.map((image, index) => (
          <div key={image.id} className={'thumb' + (image.id === current.id ? ' active' : '')}>
            <img src={'/uploads/apartments/' + image.fileName} alt="" onClick={() => setSelected(index)} />
            {onDelete && (
              <button type="button" title="Fshi fotografinë" onClick={() => onDelete(image.id)}>
                <i className="fa fa-times"></i>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
