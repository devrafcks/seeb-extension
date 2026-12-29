[![Status](https://img.shields.io/badge/status-em%20desenvolvimento-yellow)](https://github.com/devrafcks/seeb-extension)
[![Versão](https://img.shields.io/badge/versão-2.0.0-blueviolet)](https://github.com/devrafcks/seeb-extension/releases)
[![Licença MIT](https://img.shields.io/badge/licença-MIT-green)](LICENSE)

# SeeB – Extensão de Acessibilidade para Navegadores

> Projeto desenvolvido como Trabalho de Conclusão de Curso (TCC) no curso técnico em Informática para Internet da ETEC Parque Belém.

## Equipe Desenvolvedora

<table>
  <tr>
    <td align="center" valign="top">
      <img src="https://github.com/devrafcks.png" width="100px" style="border-radius: 50%;" alt="Foto de perfil de Rafael Blanco" />
      <br />
      <sub><b>Rafael Blanco</b></sub>
    </td>
    <td align="center" valign="top">
      <img src="https://github.com/beh-cwmi.png" width="100px" style="border-radius: 50%;" alt="Foto de perfil de Belinda Camila" />
      <br />
      <sub><b>Belinda Camila</b></sub>
    </td>
    <td align="center" valign="top">
      <img src="https://github.com/Mahh-cq.png" width="100px" style="border-radius: 50%;" alt="Foto de perfil de Massiel Condori" />
      <br />
      <sub><b>Massiel Condori</b></sub>
    </td>
    <td align="center" valign="top">
      <img src="https://github.com/madumarques.png" width="100px" style="border-radius: 50%;" alt="Imagem genérica de perfil de Maria Eduarda" />
      <br />
      <sub><b>Maria Eduarda</b></sub>
    </td>
    <td align="center" valign="top">
      <img src="https://github.com/devrafcks/seeb-extension/blob/main/icons/icon-128.png?raw=true" width="100px" alt="Mascote do projeto SeeB" />
      <br />
      <sub><b>SeeB</b><br /><i>Mascote do projeto</i></sub>
    </td>
  </tr>
</table>


## Sobre o Projeto

**SeeB** é uma extensão open source para navegadores que injeta um painel de acessibilidade dinâmico em qualquer site, promovendo a inclusão digital de forma prática e acessível.  

A ferramenta oferece funcionalidades como:
- **Contraste**, inversão de cores, modo escuro, brilho e saturação
- **Filtros de daltonismo**
- **Texto maior**, espaçamento, negrito e fonte legível
- **Foco para TDAH**: guia de leitura, linha de foco e pausa das animações
- **Leitura em voz alta**
- **Uso só com o teclado**: `Alt + A` abre o painel e a aba **Atalhos** lista o resto

O painel também abre pelo ícone da extensão na barra do navegador. As preferências valem para todos os sites e todas as abas.

A extensão não move nem envolve o conteúdo da página, não faz pedidos a nenhum servidor e só usa a permissão `storage`, para lembrar as preferências.

É compatível com navegadores que aceitam extensões da Chrome Web Store, como **Google Chrome**, **Opera GX** e **Microsoft Edge**.

## Objetivos

**Objetivo Geral**  
Desenvolver uma extensão de navegador que promova a acessibilidade digital, facilitando a navegação para pessoas com deficiência visual, neurodivergência ou dificuldades de leitura.

**Objetivos Específicos**
- Oferecer uma solução gratuita, intuitiva e de fácil instalação.
- Ampliar o acesso à informação por meio de uma ferramenta open source.
- Incentivar a adoção de práticas inclusivas no desenvolvimento web.


## Tecnologias Utilizadas

| Tecnologia | Finalidade |
|------------|------------|
| HTML5 & CSS3 | Estruturação e estilização da interface |
| JavaScript (ES6+) | Lógica e manipulação da página |
| Manifest V3 | Arquitetura da extensão para navegadores |
| [seeb-widget](https://github.com/devrafcks/seeb-widget) | Núcleo do painel, o mesmo do widget para sites |
| esbuild e Playwright | Build e testes num navegador real |
| Git & GitHub | Controle de versão e colaboração |
| Vercel | Hospedagem da landing page |


## Instalar pelo código

Node 22 ou mais novo.

```bash
npm install
npm run build
```

Em `chrome://extensions`, ative o **Modo do desenvolvedor**, clique em **Carregar sem compactação** e escolha a pasta `dist`.

Outros comandos: `npm test` (unidade), `npx playwright install chromium && npm run test:e2e` (extensão carregada no navegador) e `npm run zip` (pacote para a loja).

## Como Contribuir

Contribuições são bem-vindas! Para participar:

- [Abra uma issue](https://github.com/devrafcks/seeb-extension/issues) com bugs ou sugestões
- [Crie um Pull Request](https://github.com/devrafcks/seeb-extension/pulls)
- Leia as diretrizes em [`CONTRIBUTING.md`](CONTRIBUTING.md)


## Contribuidores do Repositório

<a href="https://github.com/devrafcks/seeb-extension/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=devrafcks/seeb-extension" alt="Contribuidores do projeto" />
</a>


## Agradecimentos

Agradecemos à **ETEC Parque Belém**, à comunidade open-source e a todos que contribuíram direta ou indiretamente para a realização deste projeto. O SeeB é mais do que uma extensão  é um passo em direção a uma web verdadeiramente acessível.



## Licença

Este projeto está sob a [Licença MIT](LICENSE). Você pode utilizá-lo, modificá-lo e distribuí-lo livremente, desde que mantenha os devidos créditos.
