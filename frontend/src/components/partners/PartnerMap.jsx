import { Info, MapPin } from 'lucide-react';

export default function PartnerMap({ partners, selectedId, onSelect }) {
  return (
    <div className="partner-map">
      <div className="partner-map__canvas">
        <svg
          className="partner-map__svg"
          viewBox="0 0 400 440"
          role="img"
          aria-label="Illustrative map of India with stored channel partner markers"
        >
          <path
            className="partner-map__land"
            d="M152 22 L196 18 L232 40 L270 34 L312 70 L320 104 L296 142 L284 182 L262 222 L246 268 L224 312 L202 362 L180 414 L160 352 L146 310 L118 280 L98 248 L82 210 L70 160 L92 130 L102 98 L132 78 L142 48 Z"
          />
          <path
            className="partner-map__line"
            d="M150 90 C190 118 232 132 288 140"
          />
          <path
            className="partner-map__line"
            d="M126 176 C168 188 214 184 278 178"
          />
          <path
            className="partner-map__line"
            d="M110 240 C156 250 204 246 252 242"
          />
          <path
            className="partner-map__line"
            d="M142 312 C166 324 194 326 230 316"
          />
        </svg>

        {partners.map((partner) => (
          <button
            key={partner.id}
            type="button"
            className={`partner-map__pin${
              selectedId === partner.id ? ' is-active' : ''
            }`}
            style={{ left: `${partner.mapX}%`, top: `${partner.mapY}%` }}
            aria-label={`${partner.name} in ${partner.city}, ${partner.state} (${
              partner.isSample ? 'sample marker' : 'marker'
            })`}
            aria-pressed={selectedId === partner.id}
            title={`${partner.city}, ${partner.state}`}
            onClick={() => onSelect(partner.id)}
          >
            <MapPin size={15} aria-hidden="true" />
            <span>{partner.city}</span>
          </button>
        ))}
      </div>

      <p className="partner-map__note">
        <Info size={14} aria-hidden="true" />
        Illustrative map for layout preview only. Marker positions come from
        stored latitude and longitude and are approximate. Sample listings are
        not real channel partners.
      </p>
    </div>
  );
}
