// Efficient search utility that provides near O(1) lookup performance
// by pre-computing indices for categories and search terms.

export class ProductSearchEngine {
  constructor(products = []) {
    this.products = products;
    this.initializationTime = Date.now();
    
    // Core data structures for O(1) lookups
    this.productMap = new Map();     // ID -> Product
    this.categoryIndex = new Map();  // Category -> Set<ID>
    this.keywordIndex = new Map();   // Keyword -> Set<ID>
    this.allIds = new Set();         // All IDs

    this.buildIndex();
  }

  /**
   * Builds the inverted index and category maps.
   * This runs once when products are loaded.
   */
  buildIndex() {
    this.products.forEach(product => {
      // 1. Map ID to Product for O(1) retrieval
      this.productMap.set(product.id, product);
      this.allIds.add(product.id);
      
      // 2. Index Categories for O(1) group lookup
      const cat = product.category ? product.category.toLowerCase() : 'other';
      if (!this.categoryIndex.has(cat)) {
        this.categoryIndex.set(cat, new Set());
      }
      this.categoryIndex.get(cat).add(product.id);
      
      // 3. Index Keywords for O(1) term lookup
      // Tokenize name, description, and category
      const text = `${product.name} ${product.description || ''} ${product.category || ''}`.toLowerCase();
      // Split by non-word chars and filter short words
      const tokens = new Set(text.split(/[^a-z0-9]+/));
      
      tokens.forEach(token => {
        if (!token) return;
        
        // Add full token to index
        this.addKeywordRef(token, product.id);
        
        // Optional: Add prefixes for "type-ahead" style O(1) lookup
        // We limit prefix length to avoid massive index size
        for (let i = 2; i < token.length; i++) {
           const prefix = token.substring(0, i);
           this.addKeywordRef(prefix, product.id);
        }
      });
    });
  }

  addKeywordRef(keyword, productId) {
    if (!this.keywordIndex.has(keyword)) {
      this.keywordIndex.set(keyword, new Set());
    }
    this.keywordIndex.get(keyword).add(productId);
  }

  /**
   * Search for products with O(1) complexity per term lookup.
   * @param {Object} criteria - { query: string, category: string }
   * @returns {Array} - List of matching product objects
   */
  search({ query = '', category = 'all' }) {
    let resultIds = this.allIds;

    // 1. Filter by Category (O(1))
    if (category && category !== 'all') {
      const catKey = category.toLowerCase();
      if (this.categoryIndex.has(catKey)) {
        resultIds = this.categoryIndex.get(catKey);
      } else {
        // If category doesn't exist, return empty immediately
        return [];
      }
    }

    // 2. Filter by Search Query (Intersection of O(1) lookups)
    if (query && query.trim().length > 0) {
      const searchTerms = query.toLowerCase().split(/\s+/).filter(t => t.length > 0);
      
      // We start with the current results (from category filter)
      // and intersect with each search term's result set.
      let currentMatches = new Set(resultIds);

      for (const term of searchTerms) {
        // O(1) lookup for the term
        const termMatches = this.keywordIndex.get(term);
        
        if (!termMatches) {
          // If any term has no matches, the AND query fails
          return [];
        }

        // Intersect current results with this term's matches
        // Optimization: Iterate over the smaller set
        const nextMatches = new Set();
        const [smaller, larger] = currentMatches.size < termMatches.size 
          ? [currentMatches, termMatches] 
          : [termMatches, currentMatches];

        for (const id of smaller) {
          if (larger.has(id)) {
            nextMatches.add(id);
          }
        }
        
        currentMatches = nextMatches;
        if (currentMatches.size === 0) return [];
      }
      
      resultIds = currentMatches;
    }

    // 3. Map resulting IDs back to products (O(N) where N is result count)
    // Using Array.from for clean conversion
    return Array.from(resultIds).map(id => this.productMap.get(id));
  }
}
