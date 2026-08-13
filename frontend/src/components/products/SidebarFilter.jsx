import { Filter } from 'lucide-react'

export const SidebarFilter = ({ categories, selectedCategory, onSelectCategory }) => {
  return (
    <div className="lg:w-64 flex-shrink-0">
      <div className="bg-white p-6 rounded-[2rem] shadow-lg shadow-[#C9A86A]/5 sticky top-24 border border-[#E5DFD7]">
        <div className="flex items-center gap-2 mb-6">
          <Filter className="w-5 h-5 text-[#C9A86A]" />
          <h3 className="text-lg font-bold text-[#2C2416]">Categories</h3>
        </div>
        <div className="space-y-2">
          {categories.map(category => (
            <button
              key={category.id}
              onClick={() => onSelectCategory(category.id)}
              className={`w-full text-left px-4 py-3 rounded-xl transition-all duration-300 flex items-center justify-between group ${
                selectedCategory === category.id
                  ? 'bg-[#2C2416] text-white shadow-md transform scale-105'
                  : 'text-gray-600 hover:bg-[#F5EFE7] hover:text-[#8B6F47]'
              }`}
            >
              <span className="font-medium">{category.name}</span>
              {selectedCategory === category.id && (
                <div className="w-2 h-2 rounded-full bg-[#C9A86A]"></div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
