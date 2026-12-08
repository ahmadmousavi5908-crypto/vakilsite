import CitySelectionController from "./CitySelectionController";

export default function CitySelector({ cities }) {
  return (
    <CitySelectionController>
      <div className="city-list" role="group" aria-label="انتخاب شهر محل درخواست">
        {cities.map((city, index) => (
          <button
            key={city}
            type="button"
            className={index === 0 ? "city-chip city-featured" : "city-chip"}
            aria-label={`انتخاب شهر ${city} و رفتن به فرم درخواست`}
            data-city={city}
          >
            {city}
            {index === 0 && <b>مرکز</b>}
          </button>
        ))}
      </div>
    </CitySelectionController>
  );
}
