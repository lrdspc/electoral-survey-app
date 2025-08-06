describe('Smoke Test', () => {
  it('should load the home page and display the main content', () => {
    // Visita a URL base definida no cypress.config.ts
    cy.visit('/');

    // Verifica se o elemento principal da aplicação está visível
    // Usamos 'main' como um seletor robusto para o conteúdo principal
    cy.get('main').should('be.visible');

    // Verifica se o título ou um cabeçalho principal está presente
    cy.contains('h1', 'Dashboard').should('be.visible');
  });
});
