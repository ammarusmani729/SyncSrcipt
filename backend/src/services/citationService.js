class CitationService {
  static generateAPA(paper) {
    const authors = this.formatAuthors(paper.authors);
    const year = paper.publication_year ? `(${paper.publication_year}). ` : '';
    const title = paper.title ? `${paper.title}. ` : '';
    const journal = paper.journal ? `*${paper.journal}*. ` : '';
    const doi = paper.doi ? `https://doi.org/${paper.doi}` : '';

    let citation = `${authors}${year}${title}${journal}`;
    if (doi) {
      citation += doi;
    }

    return citation.trim();
  }

  static generateMLA(paper) {
    const authors = this.formatAuthorsMLA(paper.authors);
    const title = paper.title ? `"${paper.title}." ` : '';
    const journal = paper.journal ? `*${paper.journal}*, ` : '';
    const year = paper.publication_year ? `${paper.publication_year}, ` : '';
    const doi = paper.doi ? `doi:${paper.doi}.` : '';

    let citation = `${authors}${title}${journal}${year}`;
    if (doi) {
      citation += doi;
    }

    return citation.trim();
  }

  static generateIEEE(paper) {
    const authors = this.formatAuthorsIEEE(paper.authors);
    const title = paper.title ? `"${paper.title}," ` : '';
    const journal = paper.journal ? `*${paper.journal}*, ` : '';
    const year = paper.publication_year ? `${paper.publication_year}. ` : '';
    const doi = paper.doi ? `doi: ${paper.doi}.` : '';

    let citation = `${authors}${title}${journal}${year}`;
    if (doi) {
      citation += doi;
    }

    return citation.trim();
  }

  static formatAuthors(authors) {
    if (!authors) return '';
    
    try {
      const authorList = typeof authors === 'string' ? authors.split(',').map(a => a.trim()) : authors;
      
      if (authorList.length === 0) return '';
      if (authorList.length === 1) return `${authorList[0]}. `;
      if (authorList.length === 2) return `${authorList[0]} & ${authorList[1]}. `;
      
      // For 3+ authors: First author et al.
      return `${authorList[0]} et al. `;
    } catch (error) {
      return authors ? `${authors}. ` : '';
    }
  }

  static formatAuthorsMLA(authors) {
    if (!authors) return '';
    
    try {
      const authorList = typeof authors === 'string' ? authors.split(',').map(a => a.trim()) : authors;
      
      if (authorList.length === 0) return '';
      if (authorList.length === 1) return `${authorList[0]}. `;
      if (authorList.length === 2) return `${authorList[0]} and ${authorList[1]}. `;
      
      // For 3+ authors: First author et al.
      return `${authorList[0]} et al. `;
    } catch (error) {
      return authors ? `${authors}. ` : '';
    }
  }

  static formatAuthorsIEEE(authors) {
    if (!authors) return '';
    
    try {
      const authorList = typeof authors === 'string' ? authors.split(',').map(a => a.trim()) : authors;
      
      if (authorList.length === 0) return '';
      if (authorList.length === 1) return `${authorList[0]}, `;
      if (authorList.length === 2) return `${authorList[0]} and ${authorList[1]}, `;
      
      // For 3+ authors: First author et al.
      return `${authorList[0]} et al., `;
    } catch (error) {
      return authors ? `${authors}, ` : '';
    }
  }

  static async generateCitations(paperId, pool) {
    try {
      // Get paper details
      const paperResult = await pool.query(
        "SELECT * FROM papers WHERE id = $1",
        [paperId]
      );

      if (paperResult.rows.length === 0) {
        throw new Error("Paper not found");
      }

      const paper = paperResult.rows[0];
      const citations = [];

      // Generate APA citation
      const apaCitation = this.generateAPA(paper);
      citations.push({
        paper_id: paperId,
        citation_type: 'APA',
        citation_text: apaCitation
      });

      // Generate MLA citation
      const mlaCitation = this.generateMLA(paper);
      citations.push({
        paper_id: paperId,
        citation_type: 'MLA',
        citation_text: mlaCitation
      });

      // Generate IEEE citation
      const ieeeCitation = this.generateIEEE(paper);
      citations.push({
        paper_id: paperId,
        citation_type: 'IEEE',
        citation_text: ieeeCitation
      });

      // Clear existing citations for this paper
      await pool.query("DELETE FROM citations WHERE paper_id = $1", [paperId]);

      // Insert new citations
      for (const citation of citations) {
        await pool.query(
          "INSERT INTO citations (paper_id, citation_type, citation_text) VALUES ($1, $2, $3)",
          [citation.paper_id, citation.citation_type, citation.citation_text]
        );
      }

      return citations;

    } catch (error) {
      console.error("Error generating citations:", error);
      throw error;
    }
  }
}

module.exports = CitationService;
