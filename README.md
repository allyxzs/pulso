<div align="center">
  <img src="assets/logo.svg" alt="Pulso — recorrências em dia" width="520" />
  <br /><br />
  <strong>Seu dinheiro tem pulso. Saiba quando ele se move.</strong>
  <p>Assinaturas e contas recorrentes em um painel simples, privado e feito para o dia a dia.</p>
  <p><a href="#por-que-existe">A ideia</a> · <a href="#experimente">Experimente</a> · <a href="#como-funciona">Como funciona</a></p>
</div>

---

## Por que existe

Uma assinatura pequena parece invisível até se juntar a todas as outras. **Pulso** organiza cobranças mensais e anuais, mostra o comprometimento de cada mês e coloca os próximos vencimentos no radar. Você registra o pagamento de cada ocorrência e mantém o histórico sem criar conta.

<div align="center">
  <img src="assets/demo.gif" alt="Animação ilustrativa do painel Pulso e seu gráfico de recorrências" width="980" />
  <br /><sub>Prévia visual ilustrativa. Os valores e nomes mostrados são fictícios.</sub>
</div>

## O que já dá para fazer

| Área | Ação |
| :--- | :--- |
| **Calendário** | Navegar por meses, ajustar vencimento de 29 a 31 para o último dia quando necessário e considerar planos anuais no mês correto. |
| **Orçamento** | Ver total do mês, pendências, pagamentos confirmados, média mensal e projeção de seis meses. |
| **Organização** | Criar, editar, pausar, reativar e excluir contas; separar por categoria e filtrar pagamentos. |
| **Radar** | Conferir vencimentos pendentes dos próximos 30 dias. |
| **Alertas** | Autorizar avisos do navegador para cobranças nos próximos três dias, enquanto o app estiver aberto. |
| **Portabilidade** | Importar e exportar CSV com recorrências e meses marcados como pagos. |

<table>
  <tr><td width="50%"><img src="assets/dashboard-preview.png" alt="Prévia ilustrativa do painel mensal" /></td><td width="50%"><img src="assets/analysis-preview.png" alt="Prévia ilustrativa dos gráficos e categorias" /></td></tr>
  <tr><td align="center"><sub>Painel mensal</sub></td><td align="center"><sub>Projeção e categorias</sub></td></tr>
</table>

> As imagens são composições ilustrativas da interface. Os dados reais começam vazios e são inseridos por você.

## Experimente

**Requisito:** um navegador moderno e Python 3 para o servidor local. Não há instalação de pacotes JavaScript.

```bash
python3 -m http.server 8000
```

Abra `http://localhost:8000`. Para rodar os testes, use Node.js 20 ou mais recente:

```bash
npm test
```

O projeto é estático: também funciona em hospedagem HTTPS, com caminhos relativos. O service worker guarda os arquivos da aplicação para uso offline depois do primeiro carregamento. Em servidor local, `localhost` é aceito como contexto seguro pelos navegadores atuais.

## Como funciona

```mermaid
flowchart LR
  A[Recorrências] --> B[Calendário mensal]
  B --> C[Totais e alertas]
  A --> D[Armazenamento local]
  D --> E[CSV de backup]
```

**Stack:** JavaScript em módulos ES, HTML e CSS, sem framework nem backend. O navegador salva os registros em `localStorage`. O CSV guarda nome, valor, categoria, frequência, início, dia de vencimento, notas, estado ativo e histórico de meses pagos. Importar adiciona registros ao acervo existente; exporte uma cópia antes de limpar dados do navegador.

### Regras de cálculo

- Um plano anual aparece somente no mês de sua renovação, a cada 12 meses a partir do mês inicial.
- A média mensal divide valores anuais por 12. Ela é uma referência, enquanto o total do mês mostra cobranças efetivas.
- Um vencimento no dia 31 passa para o último dia de fevereiro ou de outro mês mais curto.
- O pagamento marcado se refere ao mês da ocorrência, sem alterar os próximos meses.

### Privacidade e limites

Os dados ficam no navegador e não são sincronizados. Limpar o armazenamento do site ou trocar de dispositivo remove o acesso local aos registros; mantenha um CSV de backup. Notificações dependem da permissão do navegador e **não rodam com o app fechado**. Pulso não se conecta a bancos, não efetua pagamentos e não identifica cobranças automaticamente.

<div align="center"><sub>Feito por <a href="https://github.com/allyxzs">allyxzs</a> · Licença MIT</sub></div>
