# ☀️ BitWeather - Aplicativo de Previsão do Tempo

O BitWeather é uma aplicação web interativa desenvolvida em JavaScript puro para consulta de condições climáticas em tempo real. O aplicativo consome os serviços da Open-Meteo API para realizar geocodificação de localidades e busca detalhada de dados meteorológicos.

---

## 🚀 Funcionalidades

* Busca Inteligente por Cidade: Consulta coordenadas e temperatura atual de qualquer localidade pesquisada.
* Interface Dinâmica (Dia/Noite): Altera dinamicamente o tema de fundo da aplicação conforme o horário e estado solar da localização pesquisada.
* Ícones Meteorológicos: Exibe ícones vetoriais dinâmicos correspondentes aos códigos WMO oficiais da Open-Meteo através da biblioteca Weather Icons.
* Formatação de Data Extensa: Apresenta a data da consulta formatada por extenso no padrão brasileiro (PT-BR).
* Tratamento de Exceções & Erros: Exibição clara de mensagens para nomes inválidos, busca de cidades inexistentes, queda de rede ou falhas na API.

---

## 🛠️ Tecnologias Utilizadas

* HTML5 & CSS3: Layout responsivo construído com variáveis CSS e transições dinâmicas.
* JavaScript (ES6+): Consumo assíncrono com async/await, Fetch API e manipulação do DOM.
* Open-Meteo API: Integração com as APIs de Geocoding e Weather Forecast.
* Weather Icons: Biblioteca de ícones vetoriais customizados via CDN.
* Jest & JSDoc: Suíte de testes unitários automatizados e documentação padronizada do código.

---

## 📂 Organização das Pastas e Arquivos

O projeto segue uma estrutura simplificada e modularizada, separando a interface principal, as regras de estilização, as funções da API e a suíte de testes:

projeto_clima/
│
├── tests/
│   └── api.test.js      # Suíte de testes unitários automatizados (Jest)
│
├── .gitignore            # Arquivos ignorados pelo Git (node_modules, etc.)
├── api.js                # Lógica de integração com a API, exceções e DOM
├── index.html            # Estrutura e interface principal da aplicação
├── package.json          # Gerenciador de dependências e scripts do Node.js
├── README.md             # Documentação oficial do repositório
└── style.css             # Estilização visual e regras do tema (Dia/Noite)

---

## ⚙️ Detalhamento dos Módulos

* index.html: Contém a estrutura do formulário de busca, a área de exibição da temperatura e os containers para os erros visuais.
* style.css: Define as variáveis CSS globais, estiliza o formulário e gerencia as transições de temas para os fundos day-bg e night-bg.
* api.js: Arquivo principal documentado em JSDoc. Responsável pela normalização de texto com NFD, consumo da Geocoding API e Forecast API, conversão dos códigos WMO e manipulação dinâmica dos elementos do DOM.
* tests/api.test.js: Conjunto de testes que valida o comportamento das funções de geolocalização e clima, simulando retornos com mocks do Fetch e testando cenários de exceção (entradas vazias, falha na API e desconexão de rede).

---

## 🧪 Como Executar os Testes

1. Certifique-se de ter o Node.js instalado na sua máquina.
2. Instale as dependências do projeto executando: npm install
3. Execute a suíte de testes unitários com: npm test

---

## 👨‍💻 Autor

Desenvolvido por João Victor Ribeiro.

* GitHub: https://github.com/jvribe
* LinkedIn: https://linkedin.com/in/ribeirojv