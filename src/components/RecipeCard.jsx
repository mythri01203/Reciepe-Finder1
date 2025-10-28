import React from 'react'

export default function RecipeCard({ title, image, onViewDetails }) {
  return (
    <div className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition">
      <div className="overflow-hidden">
        <img
          src={image}
          alt={title}
          className="w-full h-48 object-cover transform group-hover:scale-105 transition duration-300"
          loading="lazy"
        />
      </div>
      <div className="p-4 flex items-center justify-between gap-3">
        <h3 className="font-semibold text-gray-800">
          {title}
        </h3>
        {onViewDetails && (
          <button
            onClick={onViewDetails}
            className="shrink-0 inline-flex items-center rounded-md bg-brand-50 text-brand-700 hover:bg-brand-100 px-3 py-1.5 text-sm font-medium border border-brand-200"
          >
            View Details
          </button>
        )}
      </div>
    </div>
  )
}
