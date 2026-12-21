# PROJECT SPECIFICATION

# Earth Distribution–AI–Robotics–Population–Productivity–Consumption–Institutions Evolutionary Simulator

SYSTEM DYNAMICS · AGENT-BASED MODELING · POLITICAL ECONOMY · LABOR ECONOMICS · AI &amp; ROBOTICS ECONOMICS · POPULATION ECONOMICS · PUBLIC POLICY

**Document type\:** System Design &amp; Research Specification (SDD)
**Specification version\:** 1.0
**Status\:** Proposed — Research and Development
**Model period\:** 2000–2100
**Primary implementation\:** Python-based simulation engine
**Architecture\:** Hybrid System Dynamics (SD) + Agent-Based Modeling (ABM)
**Primary objective\:** Investigate the conditional evolution of economic distribution, institutions, population, productivity, and human welfare under increasingly capable AI and robotics.

---

# 1\. Core System and Evolutionary Objectives

## 1.1 Fundamental Modeling Principle

The simulator must not assume that technological progress, population decline, or any particular institutional arrangement inevitably produces a predetermined economic or political outcome.

The model's central research problem is\:

**Under what combinations of technological development, automation ownership, population dynamics, resource constraints, consumption behavior, distribution mechanisms, and institutional conditions can different economic systems emerge, persist, or fail?**

The model must treat society as an evolving, adaptive, interconnected system.

Its core consists of seven coupled state variables\:

\[
X(t)=\{A(t),R(t),D(t),P(t),Q(t),C(t),I(t)\}
\]

These variables must evolve through explicit mechanisms and feedback relationships rather than being independently assigned trajectories.

## 1.2 Seven Core State Variables

### A — Artificial Intelligence Capability and Compute Concentration

Represents the development, deployment, accessibility, and ownership concentration of AI capabilities.

Subcomponents\:

- AI capability and model performance.
- Algorithmic efficiency.
- Training and inference costs.
- Compute availability and ownership.
- Data access and concentration.
- AI deployment across economic sectors.
- Open-source versus proprietary AI.
- AI research investment.
- AI capability diffusion between regions.
- Dependence on energy, semiconductor production, and critical infrastructure.

Important distinction\:

AI capability is not equivalent to economic productivity.

An AI system can become substantially more capable without producing equivalent economic output if deployment is expensive, infrastructure is constrained, organizations are resistant, or complementary resources are unavailable.

### R — Robotics and Physical Automation

Represents the penetration of AI-enabled physical automation into production and services.

Subcomponents\:

- Industrial robot penetration.
- Service robot penetration.
- Autonomous transportation.
- Construction automation.
- Agricultural automation.
- Healthcare automation.
- Household automation.
- Automation deployment costs.
- Task-level substitution elasticity.
- Human–robot complementarity.
- Maintenance and supervision labor.
- Energy consumption.
- Compute consumption.
- Robot utilization and downtime.
- Hardware depreciation and replacement.

The model must distinguish\:

1. Technically automatable tasks.
2. Economically viable automation.
3. Actually deployed automation.
4. Successfully operated automation.

These are different quantities.

### D — Distribution Regime

Represents the mechanisms through which economic output, ownership income, productivity gains, and social resources are distributed.

D must be a multidimensional state, not a single redistribution coefficient.

Subcomponents\:

| Dimension | Variables |
|--------|--------|
| Taxation | Income tax, capital gains tax, corporate tax, inheritance tax |
| Resource taxation | Land rent, mineral rent, energy rent |
| Technology taxation | Compute tax, robot rent tax, digital platform tax |
| Transfers | UBI, targeted transfers, unemployment benefits |
| Public services | Healthcare, education, housing, childcare, pensions |
| Labor institutions | Union density, bargaining coverage, minimum wages |
| Ownership | Employee ownership, cooperatives, public equity funds |
| Profit distribution | Profit sharing, dividends, public capital returns |
| Competition | Antitrust, platform regulation, market concentration |
| Capital regulation | Capital controls, financial regulation, investment screening |
| Political mechanisms | Participation, lobbying, elite capture |

The model must permit different combinations of these mechanisms.

For example\:

- High taxation with weak public services.
- Low taxation with strong employee ownership.
- High UBI with concentrated private ownership.
- Strong unions with weak public capital ownership.
- Public ownership with weak institutional accountability.
- Broadly distributed capital ownership with relatively limited taxation.

These arrangements must not be treated as equivalent.

### P — Population and Demographic Structure

Represents the size, composition, movement, and economic participation of the population.

Subcomponents\:

- Total population.
- Age distribution.
- Fertility rates.
- Mortality rates.
- Life expectancy.
- Migration and immigration restrictions.
- Emigration.
- Labor force participation.
- Educational attainment.
- Skills and occupational distribution.
- Household size.
- Dependency ratios.
- Gender differences in labor participation.
- Household formation.
- Childcare availability.
- Social security participation.

Population dynamics must be endogenous where possible.

Fertility decisions must respond to\:

- Household income.
- Housing affordability.
- Childcare costs.
- Education costs.
- Employment security.
- Gender equality.
- Social security expectations.
- Economic uncertainty.
- Cultural and institutional conditions.

Population decline must not automatically produce redistribution.

Its effects must be mediated through economic and political mechanisms.

### Q — Productivity and Productive Capacity

Represents the economy's capacity to produce goods and services.

Subcomponents\:

- Total factor productivity (TFP).
- Labor productivity.
- Capital productivity.
- Output per capita.
- Energy productivity.
- Material productivity.
- Compute productivity.
- Innovation.
- Research and development.
- Capital formation.
- Infrastructure quality.
- Human capital.
- Organizational efficiency.
- Automation productivity gains.

The model must distinguish\:

\[
\text{Productivity}
\neq
\text{Economic output}
\neq
\text{Household income}
\neq
\text{Well-being}
\]

Increasing productivity does not guarantee increasing consumption or welfare.

### C — Consumption and Aggregate Demand

Represents the consumption of goods and services by households and governments.

Subcomponents\:

- Household consumption.
- Public service consumption.
- Essential consumption.
- Discretionary consumption.
- Housing consumption.
- Healthcare consumption.
- Education consumption.
- Energy consumption.
- Digital consumption.
- Consumption inequality.
- Marginal propensity to consume.
- Household savings.
- Consumer debt.
- Aggregate demand.
- Unmet consumption needs.

The model must distinguish effective demand from potential consumption needs.

A population can have substantial unmet needs while firms simultaneously experience insufficient effective demand.

### I — Institutions and Governance

Represents the rules, organizations, political structures, and enforcement capabilities governing economic activity.

Subcomponents\:

- Property rights.
- Ownership arrangements.
- Political participation.
- Government capacity.
- Administrative efficiency.
- Judicial independence.
- Regulatory enforcement.
- Institutional legitimacy.
- Political stability.
- Elite capture.
- Lobbying influence.
- Corruption.
- Policy implementation capacity.
- International competitive constraints.
- Capital exit threats.
- Political organization.
- Collective action capacity.
- Institutional adaptation speed.

Institutional evolution must be gradual, contested, costly, and path-dependent.

The model must not represent institutional change as an automatic transition from capitalism to another system.

---

## 1.3 Mandatory Feedback Loops

The simulator must explicitly implement the following feedback mechanisms.

### Loop 1: Technology–Productivity–Distribution–Demand

\#chatgpt-mermaid-\_r_g5\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_g5\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_g5\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_g5\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_g5\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g5\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_g5\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_g5\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_g5\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_g5\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_g5\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_g5\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g5\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g5\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_g5\_ p{margin:0;}#chatgpt-mermaid-\_r_g5\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g5\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g5\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g5\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_g5\_ .label text,#chatgpt-mermaid-\_r_g5\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g5\_ .node rect,#chatgpt-mermaid-\_r_g5\_ .node circle,#chatgpt-mermaid-\_r_g5\_ .node ellipse,#chatgpt-mermaid-\_r_g5\_ .node polygon,#chatgpt-mermaid-\_r_g5\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_g5\_ .rough-node .label text,#chatgpt-mermaid-\_r_g5\_ .node .label text,#chatgpt-mermaid-\_r_g5\_ .image-shape .label,#chatgpt-mermaid-\_r_g5\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_g5\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_g5\_ .rough-node .label,#chatgpt-mermaid-\_r_g5\_ .node .label,#chatgpt-mermaid-\_r_g5\_ .image-shape .label,#chatgpt-mermaid-\_r_g5\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_g5\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_g5\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g5\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g5\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_g5\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_g5\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_g5\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g5\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g5\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_g5\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_g5\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g5\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g5\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_g5\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g5\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_g5\_ .icon-shape,#chatgpt-mermaid-\_r_g5\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_g5\_ .icon-shape p,#chatgpt-mermaid-\_r_g5\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_g5\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_g5\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g5\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_g5\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_g5\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_g5\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_g5\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_g5\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_g5\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g5\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_g5\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g5\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_g5\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_g5\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_g5\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_g5\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_g5\_ .node rect,#chatgpt-mermaid-\_r_g5\_ .node circle,#chatgpt-mermaid-\_r_g5\_ .node ellipse,#chatgpt-mermaid-\_r_g5\_ .node polygon,#chatgpt-mermaid-\_r_g5\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_g5\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_g5\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_g5\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_g5\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g5\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}AI capability AProductivity QAutomation RProfits, wages and labor shareDistribution regime DTaxes and public servicesHousehold and publicconsumptionAggregate demandInvestment and capitalformation



Interpretation\:

- AI and automation can increase productivity.
- Productivity gains can increase profits and wages.
- The allocation of these gains depends on ownership, bargaining, and institutions.
- Distribution influences consumption and investment.
- Demand influences future production capacity and automation investment.

The relationship between productivity and consumption must not be assumed positive under every distribution regime.

### Loop 2: Automation–Labor Substitution–Ownership

\#chatgpt-mermaid-\_r_g6\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_g6\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_g6\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_g6\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_g6\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g6\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_g6\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_g6\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_g6\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_g6\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_g6\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_g6\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g6\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g6\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_g6\_ p{margin:0;}#chatgpt-mermaid-\_r_g6\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g6\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g6\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g6\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_g6\_ .label text,#chatgpt-mermaid-\_r_g6\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g6\_ .node rect,#chatgpt-mermaid-\_r_g6\_ .node circle,#chatgpt-mermaid-\_r_g6\_ .node ellipse,#chatgpt-mermaid-\_r_g6\_ .node polygon,#chatgpt-mermaid-\_r_g6\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_g6\_ .rough-node .label text,#chatgpt-mermaid-\_r_g6\_ .node .label text,#chatgpt-mermaid-\_r_g6\_ .image-shape .label,#chatgpt-mermaid-\_r_g6\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_g6\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_g6\_ .rough-node .label,#chatgpt-mermaid-\_r_g6\_ .node .label,#chatgpt-mermaid-\_r_g6\_ .image-shape .label,#chatgpt-mermaid-\_r_g6\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_g6\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_g6\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g6\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g6\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_g6\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_g6\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_g6\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g6\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g6\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_g6\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_g6\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g6\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g6\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_g6\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g6\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_g6\_ .icon-shape,#chatgpt-mermaid-\_r_g6\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_g6\_ .icon-shape p,#chatgpt-mermaid-\_r_g6\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_g6\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_g6\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g6\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_g6\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_g6\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_g6\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_g6\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_g6\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_g6\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g6\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_g6\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g6\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_g6\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_g6\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_g6\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_g6\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_g6\_ .node rect,#chatgpt-mermaid-\_r_g6\_ .node circle,#chatgpt-mermaid-\_r_g6\_ .node ellipse,#chatgpt-mermaid-\_r_g6\_ .node polygon,#chatgpt-mermaid-\_r_g6\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_g6\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_g6\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_g6\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_g6\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g6\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}AI capabilityAutomation penetrationLabor substitutionWages and labor bargainingpowerDistribution regimeOwnership of automationgainsHousehold income and welfareInstitutional legitimacy



Automation can increase the bargaining power of capital owners by reducing dependence on labor.

Alternatively, collective bargaining, employee ownership, public investment, or taxation can distribute automation gains more broadly.

The model must calculate which mechanisms dominate under different parameter combinations.

### Loop 3: Population–Labor Supply–Fiscal Capacity

\#chatgpt-mermaid-\_r_g7\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_g7\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_g7\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_g7\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_g7\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g7\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_g7\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_g7\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_g7\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_g7\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_g7\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_g7\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g7\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g7\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_g7\_ p{margin:0;}#chatgpt-mermaid-\_r_g7\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g7\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g7\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g7\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_g7\_ .label text,#chatgpt-mermaid-\_r_g7\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g7\_ .node rect,#chatgpt-mermaid-\_r_g7\_ .node circle,#chatgpt-mermaid-\_r_g7\_ .node ellipse,#chatgpt-mermaid-\_r_g7\_ .node polygon,#chatgpt-mermaid-\_r_g7\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_g7\_ .rough-node .label text,#chatgpt-mermaid-\_r_g7\_ .node .label text,#chatgpt-mermaid-\_r_g7\_ .image-shape .label,#chatgpt-mermaid-\_r_g7\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_g7\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_g7\_ .rough-node .label,#chatgpt-mermaid-\_r_g7\_ .node .label,#chatgpt-mermaid-\_r_g7\_ .image-shape .label,#chatgpt-mermaid-\_r_g7\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_g7\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_g7\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g7\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g7\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_g7\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_g7\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_g7\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g7\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g7\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_g7\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_g7\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g7\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g7\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_g7\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g7\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_g7\_ .icon-shape,#chatgpt-mermaid-\_r_g7\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_g7\_ .icon-shape p,#chatgpt-mermaid-\_r_g7\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_g7\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_g7\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g7\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_g7\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_g7\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_g7\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_g7\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_g7\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_g7\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g7\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_g7\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g7\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_g7\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_g7\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_g7\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_g7\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_g7\_ .node rect,#chatgpt-mermaid-\_r_g7\_ .node circle,#chatgpt-mermaid-\_r_g7\_ .node ellipse,#chatgpt-mermaid-\_r_g7\_ .node polygon,#chatgpt-mermaid-\_r_g7\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_g7\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_g7\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_g7\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_g7\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g7\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}Population and age structureLabor supplyAge dependencyConsumption structureWages and labor scarcitySocial security fiscal pressureDistribution and taxationInstitutional policy



Population affects economic distribution through\:

- Labor availability.
- Labor scarcity.
- Wage bargaining.
- Automation incentives.
- Consumer demand.
- Social security contributions.
- Pension expenditure.
- Healthcare expenditure.
- Political representation.

Population decline can create both opportunities and constraints.

### Loop 4: Consumption–Demand–Investment

\#chatgpt-mermaid-\_r_g8\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_g8\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_g8\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_g8\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_g8\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g8\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_g8\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_g8\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_g8\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_g8\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_g8\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_g8\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g8\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g8\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_g8\_ p{margin:0;}#chatgpt-mermaid-\_r_g8\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g8\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g8\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g8\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_g8\_ .label text,#chatgpt-mermaid-\_r_g8\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g8\_ .node rect,#chatgpt-mermaid-\_r_g8\_ .node circle,#chatgpt-mermaid-\_r_g8\_ .node ellipse,#chatgpt-mermaid-\_r_g8\_ .node polygon,#chatgpt-mermaid-\_r_g8\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_g8\_ .rough-node .label text,#chatgpt-mermaid-\_r_g8\_ .node .label text,#chatgpt-mermaid-\_r_g8\_ .image-shape .label,#chatgpt-mermaid-\_r_g8\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_g8\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_g8\_ .rough-node .label,#chatgpt-mermaid-\_r_g8\_ .node .label,#chatgpt-mermaid-\_r_g8\_ .image-shape .label,#chatgpt-mermaid-\_r_g8\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_g8\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_g8\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g8\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g8\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_g8\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_g8\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_g8\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g8\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g8\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_g8\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_g8\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g8\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g8\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_g8\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g8\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_g8\_ .icon-shape,#chatgpt-mermaid-\_r_g8\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_g8\_ .icon-shape p,#chatgpt-mermaid-\_r_g8\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_g8\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_g8\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g8\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_g8\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_g8\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_g8\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_g8\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_g8\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_g8\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g8\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_g8\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g8\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_g8\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_g8\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_g8\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_g8\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_g8\_ .node rect,#chatgpt-mermaid-\_r_g8\_ .node circle,#chatgpt-mermaid-\_r_g8\_ .node ellipse,#chatgpt-mermaid-\_r_g8\_ .node polygon,#chatgpt-mermaid-\_r_g8\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_g8\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_g8\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_g8\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_g8\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g8\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}ConsumptionAggregate demandCapacity utilizationInvestmentProductivityOutput and income



The model must allow insufficient demand to constrain investment despite high productive capacity.

### Loop 5: Institutions–Ownership–Distribution

\#chatgpt-mermaid-\_r_g9\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_g9\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_g9\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_g9\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_g9\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g9\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_g9\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_g9\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_g9\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_g9\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_g9\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_g9\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g9\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g9\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_g9\_ p{margin:0;}#chatgpt-mermaid-\_r_g9\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g9\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g9\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g9\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_g9\_ .label text,#chatgpt-mermaid-\_r_g9\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g9\_ .node rect,#chatgpt-mermaid-\_r_g9\_ .node circle,#chatgpt-mermaid-\_r_g9\_ .node ellipse,#chatgpt-mermaid-\_r_g9\_ .node polygon,#chatgpt-mermaid-\_r_g9\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_g9\_ .rough-node .label text,#chatgpt-mermaid-\_r_g9\_ .node .label text,#chatgpt-mermaid-\_r_g9\_ .image-shape .label,#chatgpt-mermaid-\_r_g9\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_g9\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_g9\_ .rough-node .label,#chatgpt-mermaid-\_r_g9\_ .node .label,#chatgpt-mermaid-\_r_g9\_ .image-shape .label,#chatgpt-mermaid-\_r_g9\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_g9\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_g9\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g9\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g9\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_g9\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_g9\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_g9\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g9\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g9\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_g9\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_g9\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g9\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g9\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_g9\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_g9\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_g9\_ .icon-shape,#chatgpt-mermaid-\_r_g9\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_g9\_ .icon-shape p,#chatgpt-mermaid-\_r_g9\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_g9\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_g9\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_g9\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_g9\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_g9\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_g9\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_g9\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_g9\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_g9\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g9\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_g9\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_g9\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_g9\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_g9\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_g9\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_g9\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_g9\_ .node rect,#chatgpt-mermaid-\_r_g9\_ .node circle,#chatgpt-mermaid-\_r_g9\_ .node ellipse,#chatgpt-mermaid-\_r_g9\_ .node polygon,#chatgpt-mermaid-\_r_g9\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_g9\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_g9\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_g9\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_g9\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_g9\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}InstitutionsProperty rightsTaxation and regulationOwnership rulesAutomation gains distributionDistributionLegitimacy



Institutions determine how technology-generated economic surplus is allocated.

Institutional rules must affect incentives, capital formation, innovation, and international competitiveness.

### Loop 6: Resource–Technology–Productivity Constraints

\#chatgpt-mermaid-\_r_ga\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_ga\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_ga\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_ga\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_ga\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_ga\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_ga\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_ga\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_ga\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_ga\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_ga\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_ga\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_ga\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_ga\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_ga\_ p{margin:0;}#chatgpt-mermaid-\_r_ga\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_ga\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_ga\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_ga\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_ga\_ .label text,#chatgpt-mermaid-\_r_ga\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_ga\_ .node rect,#chatgpt-mermaid-\_r_ga\_ .node circle,#chatgpt-mermaid-\_r_ga\_ .node ellipse,#chatgpt-mermaid-\_r_ga\_ .node polygon,#chatgpt-mermaid-\_r_ga\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_ga\_ .rough-node .label text,#chatgpt-mermaid-\_r_ga\_ .node .label text,#chatgpt-mermaid-\_r_ga\_ .image-shape .label,#chatgpt-mermaid-\_r_ga\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_ga\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_ga\_ .rough-node .label,#chatgpt-mermaid-\_r_ga\_ .node .label,#chatgpt-mermaid-\_r_ga\_ .image-shape .label,#chatgpt-mermaid-\_r_ga\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_ga\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_ga\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_ga\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_ga\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_ga\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_ga\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_ga\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_ga\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_ga\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_ga\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_ga\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_ga\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_ga\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_ga\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_ga\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_ga\_ .icon-shape,#chatgpt-mermaid-\_r_ga\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_ga\_ .icon-shape p,#chatgpt-mermaid-\_r_ga\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_ga\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_ga\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_ga\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_ga\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_ga\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_ga\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_ga\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_ga\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_ga\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_ga\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_ga\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_ga\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_ga\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_ga\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_ga\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_ga\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_ga\_ .node rect,#chatgpt-mermaid-\_r_ga\_ .node circle,#chatgpt-mermaid-\_r_ga\_ .node ellipse,#chatgpt-mermaid-\_r_ga\_ .node polygon,#chatgpt-mermaid-\_r_ga\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_ga\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_ga\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_ga\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_ga\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_ga\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}AI capabilityCompute demandRoboticsMaterial demandEnergy demandResource constraintsProductivityInvestment in efficiency



AI and robotics must not be treated as costless or infinitely scalable.

Energy, minerals, land, water, carbon emissions, and compute availability constrain deployment.

---

## 1.4 Evolutionary Objectives

The model must not optimize for one predetermined economic or institutional endpoint.

Instead, define a multi-objective evaluation vector\:

\[
V(t)=
\begin{bmatrix}
V_1\\V_2\\V_3\\V_4\\
V_5\\V_6\\V_7\\V_8
\end{bmatrix}
\]

Where\:

| Objective | Evaluation dimension |
|--------|--------|
| V1 | Per capita real consumption and subjective well-being |
| V2 | Basic service coverage and poverty reduction |
| V3 | Labor share, real wage growth, and profit sharing |
| V4 | Leisure time, working hours, and job quality |
| V5 | Vulnerable-group protection and social mobility |
| V6 | Ecological and resource sustainability |
| V7 | Institutional legitimacy, stability, and responsiveness |
| V8 | Innovation, capital formation, and productivity growth |

Each dimension must have its own measurable indicators.

The simulator must not silently collapse these objectives into one score.

### Multi-objective evaluation

The system must provide\:

1. Individual objective trajectories.
2. Normalized objective comparisons.
3. Pareto-efficient scenario identification.
4. Trade-off analysis.
5. Distribution-sensitive evaluation.
6. Short-term versus long-term evaluation.
7. Intergenerational evaluation.
8. Sensitivity to alternative welfare weights.

A weighted evaluation may be offered\:

\[
W=\sum_{i=1}^{8}w_iV_i
\]

Subject to\:

\[
w_i\geq0,\qquad \sum_iw_i=1
\]

However, weights must be user-defined and must never be presented as objectively universal.

The Pareto frontier is a primary output.

A scenario is Pareto-dominated if another scenario performs at least as well in every evaluated dimension and better in at least one.

### Critical distinction: Productivity versus welfare

The model must explicitly identify the following possible outcome\:

- AI capability increases.
- Robotics penetration increases.
- Output per worker increases.
- Capital income becomes concentrated.
- Household purchasing power stagnates.
- Aggregate demand weakens.
- Public services remain insufficient.

This is a possible productivity-surplus/underconsumption outcome.

The opposite outcome must also be possible\:

- Productivity increases.
- Ownership becomes more broadly distributed.
- Public services improve.
- Working hours decline.
- Consumption rises.
- Innovation continues.

Neither outcome is predetermined.

---

# 2\. Questions This Model Can and Cannot Answer

## 2.1 Questions the Model Can Answer

The simulator should investigate\:

**Technology and distribution**

1. Under what conditions does AI automation reduce labor's share of national income?
2. How does automation ownership influence household income?
3. Can employee ownership or public capital funds distribute automation gains without excessively reducing investment?
4. Under what conditions can a highly automated economy maintain sufficient aggregate demand?
5. How do compute concentration and platform power influence economic inequality?

**Population and economic structure**

6. How does population aging influence labor scarcity and fiscal sustainability?
7. Under what conditions can population decline improve per capita resource availability?
8. When does declining population create a consumption or investment problem?
9. How do migration restrictions influence automation incentives and wage bargaining?
10. How does population structure affect pension and healthcare sustainability?

**Institutions and political economy**

11. Under what conditions does institutional change become politically feasible?
12. How do lobbying, capital flight, and collective bargaining influence redistribution?
13. Can different institutional structures produce similar welfare outcomes?
14. What conditions make redistribution financially or politically unsustainable?
15. How do institutional changes affect innovation and investment?

**Comparative evolutionary scenarios**

16. How do different ownership arrangements perform under identical technology trajectories?
17. How do different population trajectories interact with automation?
18. What combinations of taxation, transfers, public services, and ownership generate different Pareto frontiers?
19. What conditions produce institutional instability?
20. How resilient are different economic arrangements to resource shortages and economic shocks?

## 2.2 Questions the Model Cannot Answer Reliably

The simulator cannot\:

- Predict the exact year AGI will emerge.
- Predict the exact year human labor becomes economically unnecessary.
- Determine a universal population threshold for redistribution.
- Guarantee the emergence of UBI or any particular political system.
- Predict the future political decisions of actual governments.
- Determine the inevitable future of capitalism or any alternative economic system.
- Produce reliable individual-level predictions for specific people.
- Establish causal relationships solely from historical correlations.
- Predict technological breakthroughs with certainty.
- Establish a universal optimum for human welfare.

Its outputs are conditional scenario results, not deterministic forecasts.

---

# 3\. Project Overview and Research Questions

## 3.1 Project Definition

The project is a research-grade evolutionary economic simulator combining\:

- System Dynamics.
- Agent-Based Modeling.
- Computational political economy.
- Demographic modeling.
- AI and robotics economics.
- Ecological economics.
- Public finance.
- Multi-objective optimization.

The simulator will model interactions between technological development, ownership, labor markets, population, consumption, and institutional adaptation.

## 3.2 Primary Research Questions

The main research question\:

**How do technological automation, demographic transitions, ownership structures, consumption behavior, and institutional adaptation jointly influence the long-term distribution of economic resources and human welfare?**

Secondary questions\:

- Can economic output grow while median household welfare declines?
- Can automation increase leisure without creating widespread income insecurity?
- Can declining population and high automation coexist with strong economic growth?
- What institutional conditions allow automation gains to be shared?
- Can a highly concentrated AI economy remain politically stable?
- How do resource constraints alter the economic benefits of automation?
- Can public capital ownership provide a sustainable alternative or complement to taxation?
- What combinations of population, technology, and institutions generate resilient economic systems?

## 3.3 Research Hypotheses

Each hypothesis must be falsifiable.

| ID | Hypothesis | Potential falsification |
|--------|--------|--------|
| H1 | Automation's impact on labor share depends substantially on ownership and bargaining power. | Labor share follows similar trajectories across ownership regimes after controlling for technology. |
| H2 | Population aging increases fiscal pressure under unchanged social insurance rules. | Aging produces no meaningful increase in net fiscal pressure under controlled assumptions. |
| H3 | Higher productivity does not necessarily increase median consumption. | Median consumption consistently tracks productivity across different distribution regimes. |
| H4 | Strong consumption feedback can influence long-term investment and productivity. | Changing consumption propensity has negligible effects after controlling for investment conditions. |
| H5 | Capital concentration can weaken redistribution capacity through lobbying and relocation. | Changes in concentration have no measurable effect on political influence or capital mobility. |
| H6 | Public capital ownership can distribute automation gains differently from taxation alone. | Ownership arrangements produce indistinguishable income and welfare distributions. |
| H7 | Resource constraints can limit automation returns. | Removing resource constraints produces no material change in deployment or output. |
| H8 | Institutional adaptation speed influences crisis recovery. | Different policy response lags produce no measurable difference in recovery outcomes. |

These are research hypotheses, not established universal laws.

---

# 4\. System Boundary and Assumption List

## 4.1 Time Boundary

| Version | Time range | Step |
|--------|--------|--------|
| MVP | 20–50 years | Annual |
| Full model | 2000–2100 | Annual |
| Experimental extension | Configurable | Quarterly |

Historical initialization should use observed data where available.

Future variables must be scenario-driven or endogenous.

No specific future year should be assigned a deterministic technological or institutional transition.

## 4.2 Geographic Boundary

Full version: 6–10 economic regions.

Proposed regional archetypes\:

1. North America.
2. European Union.
3. China.
4. South Asia.
5. East Asia excluding China.
6. Middle East and North Africa.
7. Sub-Saharan Africa.
8. Latin America.
9. Other advanced economies.
10. Other emerging economies.

These are modeling categories, not claims that every country within a region behaves identically.

MVP: three configurable regions representing\:

- Advanced, capital-intensive economies.
- Industrializing, manufacturing-intensive economies.
- Labor-abundant, lower-income economies.

## 4.3 Economic Boundary

Include\:

- Households.
- Firms.
- Capital owners.
- Governments.
- Financial institutions.
- Labor organizations.
- AI and robotics systems.
- International trade.
- Capital flows.
- Migration.
- Technology diffusion.

## 4.4 Resource Boundary

Include explicit constraints for\:

- Energy.
- Critical minerals.
- Water.
- Land.
- Carbon emissions.
- Compute infrastructure.
- Semiconductor supply.
- Industrial capacity.

## 4.5 Modeling Assumptions

1. Economic agents have bounded rationality.
2. Agents respond to incentives but possess imperfect information.
3. Firms differ in productivity and financial capacity.
4. Households differ in income, age, wealth, skills, and consumption preferences.
5. Governments have limited administrative and fiscal capacity.
6. Political institutions have inertia.
7. Technology diffusion is heterogeneous.
8. Capital and labor are not perfectly mobile.
9. International trade creates dependencies and vulnerabilities.
10. Environmental resources impose physical constraints.
11. Shocks can produce persistent changes.
12. Institutional and behavioral parameters may change over time.

Every assumption must be documented and configurable where practical.

---

# 5\. Definitions of Agents, Sectors, Regions, and Time Steps

## 5.1 Agent Architecture

The ABM must include eight agent categories.

### Household agents

Attributes\:

- Household size.
- Age composition.
- Wealth.
- Income.
- Employment status.
- Education.
- Skills.
- Consumption preferences.
- Savings.
- Debt.
- Housing costs.
- Social security eligibility.
- Exposure to automation.

Decision rules\:

- Consume or save.
- Participate in the labor market.
- Acquire education or retrain.
- Migrate.
- Form households.
- Have children.
- Organize collectively.
- Participate politically.

### Worker agents

Represent labor-market participants within households.

Attributes\:

- Occupation.
- Skill profile.
- Wage.
- Working hours.
- Job security.
- Automation exposure.
- Bargaining coverage.
- Retraining accessibility.

Decision rules\:

- Accept employment offers.
- Change employers.
- Retrain.
- Bargain collectively.
- Reduce working hours.
- Migrate.
- Participate in protests or organizations.

### Firm agents

Attributes\:

- Sector.
- Capital stock.
- Productivity.
- Profitability.
- Market share.
- AI adoption.
- Robot adoption.
- Labor intensity.
- Energy intensity.
- Tax burden.
- Ownership structure.
- Debt.
- International mobility.

Decision rules\:

- Hire workers.
- Invest in automation.
- Invest in research.
- Adjust prices.
- Change wages.
- Relocate capital.
- Outsource.
- Lobby.
- Distribute profits.
- Retain earnings.

### Capital-owner agents

Represent shareholders, private equity owners, institutional investors, and other capital owners.

Attributes\:

- Wealth.
- Ownership shares.
- Portfolio allocation.
- Geographic exposure.
- Political influence.
- Risk tolerance.

Decision rules\:

- Invest.
- Divest.
- Relocate capital.
- Lobby.
- Support or oppose policies.
- Purchase ownership stakes.

### Government agents

Attributes\:

- Tax authority.
- Public debt.
- Fiscal capacity.
- Administrative capacity.
- Political legitimacy.
- Coalition composition.
- Policy preferences.
- Public service capacity.

Decision rules\:

- Set taxes.
- Allocate budgets.
- Adjust transfers.
- Regulate markets.
- Invest in public capital.
- Negotiate internationally.
- Respond to crises.

### Labor organizations

Include\:

- Trade unions.
- Industry associations.
- Worker cooperatives.
- Professional organizations.
- Civil society organizations.

Decision rules\:

- Organize workers.
- Negotiate.
- Coordinate industrial action.
- Lobby.
- Form coalitions.
- Support or oppose institutional reforms.

### AI and robotics agents

Represent deployed automated production capacity.

They do not need human-like preferences.

Attributes\:

- Capability.
- Utilization.
- Cost.
- Reliability.
- Maintenance requirements.
- Energy demand.
- Compute demand.
- Sectoral applicability.
- Human complementarity.

### Financial institutions

Attributes\:

- Lending capacity.
- Interest rates.
- Risk appetite.
- Capital adequacy.
- International exposure.
- Asset concentration.

Decision rules\:

- Finance investment.
- Allocate credit.
- Price risk.
- Respond to defaults.
- Adjust lending standards.

## 5.2 Economic Sectors

Full model: ten sectors.

| Sector | Principal activities |
|--------|--------|
| Agriculture | Food, forestry, fisheries |
| Manufacturing | Industrial production |
| Energy | Generation, storage, distribution |
| Construction | Housing and infrastructure |
| Transport | Logistics and mobility |
| Healthcare | Medical and care services |
| Education | Training and knowledge services |
| Finance | Banking, insurance, investment |
| Digital services | AI, software, platforms, telecommunications |
| Public services | Administration, public safety, social services |

MVP combines these into five sectors\:

1. Primary production and resources.
2. Manufacturing and construction.
3. Energy and infrastructure.
4. Market and digital services.
5. Healthcare, education, and public services.

## 5.3 Time Step

Annual simulation cycle\:

1. Update exogenous conditions.
2. Update AI capability.
3. Update automation costs and feasibility.
4. Update firm investment decisions.
5. Update robot and AI deployment.
6. Calculate sectoral production.
7. Calculate labor demand and wages.
8. Update household income and consumption.
9. Update population and migration.
10. Calculate taxes and public expenditure.
11. Update political pressure and institutional decisions.
12. Update resource constraints.
13. Calculate welfare and stability indicators.
14. Store results.

Within-year events may be approximated through transition probabilities or subannual event modules.

---

# 6\. Variable Table and Data Dictionary

## 6.1 Core State Variables

The following ranges are initial modeling conventions. They must be configurable and calibrated against data.

| Variable | Name | Unit | Initial range | Type |
|--------|--------|--------|--------|--------|
| A | AI capability index | Normalized 0–1 or unbounded index | 0–1 normalized | Endogenous |
| A1 | Compute concentration | HHI or 0–1 | 0–1 | Endogenous |
| A2 | AI deployment cost | Real currency/output unit | Positive | Endogenous |
| A3 | AI research investment | % GDP | 0–100% | Endogenous |
| R | Automation penetration | % automatable task capacity deployed | 0–100% | Endogenous |
| R1 | Robot density | Robots per 10,000 workers | Nonnegative | Endogenous |
| R2 | Maintenance labor | Worker-hours per robot | Positive | Endogenous |
| R3 | Automation energy use | MWh/output unit | Nonnegative | Endogenous |
| D | Distribution regime vector | Multiple indicators | Configurable | Endogenous |
| P | Population | Persons | Nonnegative | Endogenous |
| P1 | Fertility rate | Births per woman | 0–10 | Endogenous |
| P2 | Mortality rate | Deaths per 1,000 | 0–1,000 | Endogenous |
| P3 | Migration | Persons/year | Signed | Endogenous |
| P4 | Dependency ratio | Ratio | 0–10 | Endogenous |
| Q | Productivity index | Normalized or real output/hour | Positive | Endogenous |
| Q1 | TFP | Index | Positive | Endogenous |
| Q2 | Output per capita | Real currency/person | Positive | Endogenous |
| C | Consumption | Real currency/year | Nonnegative | Endogenous |
| C1 | MPC | Share of disposable income | 0–1 | Endogenous |
| I | Institutional quality index | Normalized 0–1 | 0–1 | Endogenous |

The seven primary state variables must remain independently inspectable.

D and I must not be represented by one combined variable.

## 6.2 Distribution Variables

| Variable | Unit |
|--------|--------|
| Income tax rate | % |
| Corporate tax rate | % |
| Capital gains tax rate | % |
| Inheritance tax rate | % |
| Compute tax rate | % or cost per unit |
| Robot rent tax rate | % |
| Resource rent tax rate | % |
| UBI | Real currency/person/year |
| Public healthcare spending | % GDP |
| Education spending | % GDP |
| Housing support | % GDP |
| Childcare spending | % GDP |
| Pension expenditure | % GDP |
| Union density | % workers |
| Bargaining coverage | % workers |
| Minimum wage | Real currency/hour |
| Profit sharing | % eligible profits |
| Employee ownership | % corporate equity |
| Public ownership | % productive capital |
| Capital controls | Policy index |
| Antitrust enforcement | Index |
| Lobbying intensity | % GDP or normalized index |

## 6.3 Labor Market Variables

- Labor force participation.
- Employment rate.
- Unemployment rate.
- Underemployment rate.
- Reemployment probability.
- Average real wage.
- Median real wage.
- Labor share.
- Average working hours.
- Job quality.
- Occupational displacement.
- Skill mismatch.
- Retraining completion.
- Informal employment.
- Collective bargaining coverage.

## 6.4 Economic Variables

- GDP.
- GDP per capita.
- TFP.
- Capital stock.
- Capital depreciation.
- Investment rate.
- Household savings.
- Government revenue.
- Government expenditure.
- Public debt.
- Fiscal deficit.
- Profit share.
- Property income.
- Economic concentration.
- Aggregate demand.
- Capacity utilization.

## 6.5 Resource Variables

- Total energy consumption.
- Renewable energy share.
- Fossil fuel consumption.
- Carbon emissions.
- Remaining carbon budget.
- Critical mineral consumption.
- Mineral supply capacity.
- Water consumption.
- Land use.
- Compute energy intensity.
- Compute capacity.
- Semiconductor availability.

## 6.6 Vulnerability Variables

Separate indicators must be calculated for\:

- Low-skilled workers.
- Displaced workers.
- Elderly households.
- Childless households.
- Households without savings.
- Informal workers.
- Disabled or care-dependent populations.
- Single-parent households.
- Rural populations.
- Migrant workers.

These groups may overlap. Their results must not be added together as if they were mutually exclusive populations.

## 6.7 Exogenous Versus Endogenous Variables

Every variable must carry a metadata field\:

`variable_class = endogenous | exogenous | scenario_control | calibrated_constant`

Examples\:

| Variable | Default classification |
|--------|--------|
| Global energy shock | Exogenous |
| AI capability growth | Scenario-controlled |
| AI deployment | Endogenous |
| Automation penetration | Endogenous |
| Fertility | Endogenous |
| Migration restrictions | Scenario-controlled or endogenous |
| UBI | Endogenous or scenario-controlled |
| Union density | Endogenous |
| Institutional legitimacy | Endogenous |
| Capital flight | Endogenous |
| Carbon budget | Exogenous physical constraint |
| Public policy response | Endogenous |

The classification must be visible in the UI and exported data.

---

# 7\. Mechanism Equations, Rules, and Pseudocode

## 7.1 Modeling Architecture

Use a hybrid model\:

**System Dynamics layer**

Handles\:

- Aggregate production.
- Capital accumulation.
- Population stocks.
- Fiscal balances.
- Resource stocks.
- Consumption.
- Institutional state variables.

**ABM layer**

Handles\:

- Household decisions.
- Firm investment.
- Labor-market matching.
- Capital relocation.
- Collective action.
- Political coalitions.
- Institutional adaptation.

Agents interact with aggregate state variables. Their collective decisions update the System Dynamics layer.

## 7.2 Production Function

For region \(r\) and sector \(s\)\:

\[
Y_{r,s,t}=
A_{r,s,t}^{\alpha}
K_{r,s,t}^{\beta}
L_{r,s,t}^{\gamma}
R_{r,s,t}^{\delta}
E_{r,s,t}^{\epsilon}
\]

This is a preliminary functional specification.

The final implementation should support a task-based production function or nested CES structure because AI, labor, robots, and traditional capital are not necessarily simple substitutes.

A proposed labor-automation structure\:

\[
Y=A\left[
\theta L^{\rho}+
(1-\theta)M^{\rho}
\right]^{1/\rho}
\]

Where\:

- \(L\)\: Human labor input.
- \(M\)\: Effective automated task capacity.
- \(\theta\)\: Relative contribution.
- \(\rho\)\: Substitution parameter.

The substitution elasticity is\:

\[
\sigma=\frac{1}{1-\rho}
\]

The model must distinguish task substitution from complete occupational replacement.

## 7.3 AI Capability Growth

A baseline growth formulation\:

\[
A_{t+1}=A_t
\exp(g_A+\epsilon_A)
\]

Where\:

- \(g_A\)\: Scenario-controlled capability growth.
- \(\epsilon_A\)\: Stochastic innovation shock.

Growth may be constrained by\:

- Compute availability.
- Research investment.
- Energy availability.
- Semiconductor supply.
- Data access.
- Algorithmic efficiency.
- Institutional restrictions.

An optional logistic saturation model\:

\[
A_t=\frac{A_{\max}}
{1+\exp[-k(t-t_0)]}
\]

The parameters must be scenario-dependent.

Neither formulation should be treated as a known universal AI capability law.

## 7.4 Compute Concentration

Calculate the concentration of AI compute using the Herfindahl-Hirschman Index\:

\[
HHI_A=\sum_i s_i^2
\]

Where \(s_i\) is the share of compute controlled by firm or ownership group \(i\)\.

Concentration must influence\:

- Market power.
- AI access costs.
- Innovation incentives.
- Lobbying resources.
- Technology diffusion.
- Distribution of AI-generated income.

## 7.5 Automation Adoption

Firm \(i\) adopts automation if\:

\[
NPV_i^{automation}>
NPV_i^{human}
\]

Where the comparison includes\:

- Capital expenditure.
- Maintenance costs.
- Energy costs.
- Compute costs.
- Wages.
- Taxation.
- Financing costs.
- Expected utilization.
- Productivity gains.
- Reliability.
- Regulatory costs.
- Relocation alternatives.

Adoption probability may be represented as\:

\[
Pr(R_i=1)=
\frac{1}{1+\exp(-\lambda Z_i)}
\]

Where \(Z_i\) represents the net expected economic advantage of automation.

Automation adoption must not equal technical feasibility.

## 7.6 Task Exposure and Labor Substitution

Each occupation contains a vector of tasks.

\[
Exposure_j=
\sum_k w_{j,k}a_{k}
\]

Where\:

- \(w_{j,k}\)\: Task weight in occupation \(j\)\.
- \(a_k\)\: Technical automation capability for task \(k\)\.

Effective displacement additionally depends on deployment cost, adoption, regulation, and human complementarity.

Employment change\:

\[
\Delta L=
L_{creation}
-L_{displacement}
-L_{hours\ reduction}
+L_{maintenance}
+L_{complementary}
\]

This distinction is essential.

Automation can eliminate tasks while creating new occupations or increasing demand for complementary labor.

## 7.7 Capital Accumulation

\[
K_{t+1}=(1-\delta_K)K_t+I_t
\]

Investment depends on\:

- Expected profitability.
- Interest rates.
- Demand expectations.
- Credit availability.
- Technological opportunities.
- Policy uncertainty.
- Resource constraints.

\[
I_t=f(\Pi_t,Demand_t,r_t,Policy_t,Resources_t)
\]

## 7.8 Distribution of Automation Gains

The automation surplus must be divided among\:

1. Capital owners.
2. Employees.
3. Public capital funds.
4. Government revenue.
5. Consumers through lower prices.

A conceptual allocation\:

\[
S_A=
S_K+S_W+S_P+S_G+S_C
\]

Where the shares are nonnegative and sum to the realized automation surplus.

Allocation must be derived from ownership, competition, taxation, wages, and bargaining mechanisms.

It must not be assigned through an arbitrary fixed assumption in the core model.

## 7.9 Household Income

For household \(h\)\:

\[
Y_h=
W_h+
R_h+
T_h+
B_h+
O_h
\]

Where\:

- \(W_h\)\: Labor income.
- \(R_h\)\: Capital and property income.
- \(T_h\)\: Public transfers.
- \(B_h\)\: Public service benefits expressed in equivalent value.
- \(O_h\)\: Other income.

Avoid double-counting public services as both cash income and actual household consumption.

## 7.10 Consumption Function

A baseline\:

\[
C_h=c_h(Y_h-T_hax_h)
\]

Where \(c_h\) is household marginal propensity to consume.

A more complete formulation\:

\[
C_h=f(Y_h,Wealth_h,Debt_h,
Uncertainty_h,Age_h,Prices_h)
\]

Aggregate demand\:

\[
AD=C_{household}+C_{government}+I+G_{net}
\]

Where trade is included through exports and imports when calculating regional demand.

Consumption must be constrained by real productive capacity and available resources.

## 7.11 Productivity Feedback

Productivity growth\:

\[
g_Q=
f(g_A,g_R,g_K,g_H,
EnergyEfficiency,Innovation)
\]

Where \(g_H\) represents human capital improvement.

The realized productivity benefit must be adjusted for\:

- Deployment delays.
- Organizational adaptation.
- Energy limitations.
- Compute costs.
- Maintenance labor.
- Supply-chain constraints.
- Diminishing returns.

## 7.12 Population Dynamics

Use age-structured population accounting.

For each age group\:

\[
P_{a+1,t+1}=P_{a,t}(1-m_{a,t})+Migration_{a,t}
\]

Births\:

\[
Births_t=
\sum_a F_{a,t}P^{fertile}_{a,t}
\]

Total population\:

\[
P_{t+1}=P_t+Births_t-Deaths_t+NetMigration_t
\]

Fertility\:

\[
F_t=f(
Income,
Housing,
Childcare,
GenderEquality,
Security,
Uncertainty,
SocialProtection)
\]

The fertility function must be empirically calibrated where possible.

The model must not assume that income growth necessarily increases or decreases fertility.

## 7.13 Fiscal Sustainability

Government revenue\:

\[
Revenue=
Tax_{labor}
+Tax_{capital}
+Tax_{inheritance}
+Tax_{resource}
+Tax_{technology}
+OtherRevenue
\]

Government expenditure\:

\[
Expenditure=
Transfers+
PublicServices+
Healthcare+
Pensions+
Infrastructure+
DebtService
\]

Fiscal balance\:

\[
FB=Revenue-Expenditure
\]

Social security sustainability must account for\:

- Contributors.
- Beneficiaries.
- Contribution rates.
- Benefit formulas.
- Retirement age.
- Labor participation.
- Wage growth.
- Investment returns.
- Government subsidies.

## 7.14 Political Economy and Institutional Evolution

Institutional change must be endogenous in the main model.

A policy-change probability can be modeled as\:

\[
Pr(\Delta D)=
\sigma(
\beta_1 Crisis+
\beta_2 Organization+
\beta_3 LegitimacyLoss+
\beta_4 CoalitionSupport
-\beta_5 Lobbying
-\beta_6 CapitalExit
-\beta_7 ImplementationCost
)
\]

Where \(\sigma\) is the logistic function.

Additional variables\:

- Protest intensity.
- Electoral pressure.
- Labor organization.
- Employer resistance.
- Public opinion.
- Fiscal capacity.
- Administrative capacity.
- International competition.
- Policy learning.
- Historical institutional inertia.

Policy implementation must have a separate probability and time delay.

A government may announce a policy without successfully implementing it.

Institutional changes must have costs\:

- Administrative costs.
- Political resistance.
- Transition costs.
- Capital relocation risks.
- Legal constraints.
- Coordination costs.

## 7.15 Agent Decision Rules

### Household behavior

```
FOR each household:

    Update income, wealth, age, and employment.

    Calculate essential consumption requirements.

    Estimate expected future income and uncertainty.

    Decide consumption and savings.

    If employment risk increases:
        Consider retraining.
        Search for employment.
        Consider migration if feasible.

    Update fertility and household formation decisions.

    Evaluate political and collective participation.

END
```



### Firm behavior

```
FOR each firm:

    Observe market demand and productivity.

    Estimate human labor costs.

    Estimate AI and robot deployment costs.

    Estimate energy and compute availability.

    Calculate automation investment returns.

    Compare automation, hiring, outsourcing,
    relocation, and reduced production.

    Select investment strategy.

    Update wages and labor demand.

    Decide whether to lobby or support policy changes.

END
```



### Government behavior

```
FOR each government:

    Observe fiscal position.

    Observe unemployment and inequality.

    Observe institutional legitimacy.

    Observe organized political pressure.

    Evaluate available policy options.

    Account for administrative and political constraints.

    Estimate capital relocation and trade responses.

    Determine policy adoption probability.

    If policy adopted:
        Schedule implementation.

    Evaluate policy outcomes.

    Update institutional learning.

END
```



### Labor organization behavior

```
FOR each labor organization:

    Estimate worker exposure to automation.

    Evaluate membership and bargaining capacity.

    Identify potential coalition partners.

    Decide whether to negotiate, organize,
    lobby, strike, or support policy reform.

    Update collective bargaining coverage.

END
```



## 7.16 Capital Mobility

Capital relocation probability must respond to\:

- Tax differentials.
- Regulatory differences.
- Market access.
- Infrastructure.
- Labor costs.
- Political risk.
- Resource availability.
- International restrictions.
- Relocation costs.

Capital flight must not be treated as an automatic consequence of taxation.

Different forms of capital must have different mobility characteristics.

Physical infrastructure, intellectual property, financial assets, and highly mobile digital businesses should not share one universal mobility parameter.

## 7.17 Failure Mechanisms

The simulator must explicitly model\:

- Automation gain concentration.
- Aging-related fiscal crisis.
- Capital flight.
- Political repression.
- Political co-optation.
- Supply-chain disruption.
- Energy shortages.
- Mineral shortages.
- Underconsumption.
- Financial instability.
- Political polarization.
- Institutional legitimacy collapse.

Failure thresholds must be configurable and empirically justified.

The model must allow recovery, adaptation, and institutional reform after crises.

---

# 8\. Scenario Matrix and Experimental Design

## 8.1 Mandatory Scenarios

The following scenarios must be available as independent experiment presets.

| ID | Scenario | Principal configuration |
|--------|--------|--------|
| A | Baseline: Institutional inertia | Slow institutional adaptation, existing ownership patterns |
| B | Strong redistribution | Higher capital and inheritance taxes, stronger public services and collective bargaining |
| C | Socialization of automation gains | Public capital funds, employee ownership, compute and robot rent taxation |
| D | Population decline | Low fertility, aging, restricted migration |
| E | Population decline + high automation + concentration | Rapid automation with concentrated ownership |
| F | Population decline + high automation + shared gains | Rapid automation with broad ownership and redistribution |
| G | Boycott and capital exit | International boycott, sanctions, capital relocation |
| H1 | Concentrated AGI ownership | Limited ownership and governance concentration |
| H2 | Shared AGI governance | Distributed ownership, public oversight, shared infrastructure |
| I | Energy and mineral constraints | Restricted resource supply and rising costs |
| J | Political capture and policy lag | High lobbying, weak institutional responsiveness |
| K | Productivity surplus and underconsumption | High output potential, concentrated income, weak consumption |
| L1 | Strong demand feedback | Consumption strongly affects investment and utilization |
| L2 | Weak demand feedback | Investment responds less to household consumption |

All scenario labels describe assumptions, not predicted outcomes.

## 8.2 Counterfactual Requirements

The simulator must support controlled experiments.

Example\:

**Experiment 1: Identical technology, different distribution**

Hold constant\:

- AI capability growth.
- Automation deployment costs.
- Robot efficiency.
- Energy availability.
- Population trajectory.

Change\:

- Ownership.
- Taxation.
- Public services.
- Bargaining coverage.

Compare\:

- Median consumption.
- Labor share.
- Poverty.
- Investment.
- Innovation.
- Institutional stability.

**Experiment 2: Identical institutions, different population trajectories**

Hold constant\:

- Technology.
- Ownership.
- Taxation.
- Public services.

Change\:

- Fertility.
- Mortality.
- Migration.
- Age structure.

Measure the effects on\:

- Labor supply.
- Wages.
- Fiscal sustainability.
- Automation incentives.
- Per capita output.
- Household welfare.

**Experiment 3: Identical automation, different ownership**

Compare\:

- Private ownership.
- Employee ownership.
- Public capital funds.
- Mixed ownership.

Measure who receives the additional surplus.

**Experiment 4: Demand sensitivity**

Hold production technology constant and change household consumption propensity and income distribution.

Measure the impact on\:

- Capacity utilization.
- Investment.
- Employment.
- Capital accumulation.
- Productivity.

## 8.3 Factorial Experimental Design

The simulator must support\:

- One-factor-at-a-time analysis.
- Full factorial experiments for small parameter sets.
- Fractional factorial experiments.
- Latin Hypercube Sampling.
- Monte Carlo simulation.
- Global sensitivity analysis.
- Parameter sweeps.
- Scenario combinations.

Avoid testing only one favorable parameter combination.

The system should identify interaction effects.

For example\:

\[
Effect_{Automation}
\neq
Effect_{Automation}
+
Effect_{Redistribution}
\]

when the mechanisms interact nonlinearly.

## 8.4 Shock Experiments

Optional shocks\:

- AI capability breakthrough.
- Compute price collapse.
- Energy price spike.
- Semiconductor shortage.
- Major financial crisis.
- Pandemic.
- International conflict.
- Trade restrictions.
- Large migration event.
- Severe climate event.
- Institutional legitimacy shock.

Shock magnitude, duration, and recovery must be configurable.

---

# 9\. Indicators, Visualization, and Multi-Objective Evaluation

## 9.1 Annual Output Requirements

For every region, scenario, and simulated year, output\:

**Core state trajectories**

- A.
- R.
- D.
- P.
- Q.
- C.
- I.

**Economic welfare**

- GDP per capita.
- Real household consumption per capita.
- Median consumption.
- Poverty rate.
- Basic service coverage.
- Leisure time.
- Job quality.

**Distribution**

- Labor share.
- Capital income share.
- Profit share.
- Rent share.
- Gini coefficient.
- Wealth concentration.
- Property income concentration.
- Employee ownership.
- Public ownership.

**Labor market**

- Employment.
- Unemployment.
- Reemployment.
- Skill mismatch.
- Labor force participation.
- Automation displacement.
- Average working hours.
- Wage growth.

**Market structure**

- Capital concentration.
- Firm concentration.
- Platform market share.
- AI compute concentration.
- Market power.

**Government**

- Tax structure.
- Fiscal deficit.
- Public debt.
- Social security sustainability.
- Public service expenditure.
- Transfer expenditure.
- Tax collection efficiency.

**Ecology and resources**

- Energy use.
- Carbon emissions.
- Mineral consumption.
- Water use.
- Land use.
- Compute consumption.
- Resource scarcity index.

**Politics and institutions**

- Institutional legitimacy.
- Political stability.
- Policy response probability.
- Protest intensity.
- Boycott intensity.
- Lobbying intensity.
- Elite capture.
- Institutional adaptation speed.

**Vulnerable groups**

Report separate outcome trajectories for all groups defined in Section 6.6.

## 9.2 Visualization Requirements

The UI must provide the following visualizations.



**1\. Seven-variable evolutionary dashboard**

Display A, R, D, P, Q, C, I across time with synchronized region and scenario filters.

---



**2\. Distribution dashboard**

Lorenz curves, income shares, wealth concentration, ownership structures, and labor share.

---



**3\. Population dashboard**

Age pyramids, fertility, mortality, migration, and dependency ratios.

---



**4\. Pareto frontier explorer**

Compare welfare, sustainability, equality, innovation, and stability.

---



**5\. Causal feedback explorer**

Show relationships between automation, productivity, demand, distribution, and institutions.

---



**6\. Resource constraints dashboard**

Track energy, minerals, carbon, compute, and material efficiency.

## 9.3 Multi-Objective Comparison

The comparison engine must support\:

- Scenario ranking by individual objective.
- Pareto dominance identification.
- Pareto frontier visualization.
- User-defined welfare weights.
- Worst-case outcome comparison.
- Median and percentile outcomes.
- Intergenerational outcome comparison.
- Vulnerable-group outcome comparison.

A scenario must not be labeled universally best.

The interface should explain why a scenario performs well on some objectives and poorly on others.

## 9.4 Distribution-Sensitive Welfare

Aggregate GDP and average consumption are insufficient.

The simulator must calculate\:

- Mean household consumption.
- Median household consumption.
- Bottom 10% consumption.
- Bottom 20% consumption.
- Top 10% income share.
- Top 1% wealth share.
- Poverty gap.
- Basic-needs deprivation.

Where possible, include a distribution-sensitive welfare measure\:

\[
W_{\epsilon}=
\frac{1}{N}\sum_{h=1}^{N}
\frac{c_h^{1-\epsilon}-1}{1-\epsilon}
\]

For \(\epsilon=1\), use logarithmic utility.

The inequality-aversion parameter must be configurable and should not replace the separate distribution indicators.

## 9.5 Leisure and Job Quality

Leisure must be measured as available non-work time after accounting for\:

- Paid work.
- Unpaid care work.
- Commuting.
- Education and retraining.
- Unemployment-related job searching.

Job quality should include\:

- Employment security.
- Physical risk.
- Psychological demands.
- Autonomy.
- Compensation.
- Working conditions.

Unemployment must not automatically be counted as desirable leisure.

---

# 10\. Calibration, Validation, Sensitivity Analysis, and Monte Carlo

## 10.1 Calibration Principles

The simulator must distinguish\:

1. Historical calibration.
2. Structural parameter estimation.
3. Scenario assumptions.
4. Expert-defined parameters.
5. Uncertain parameters.

Parameters must not be tuned solely to produce a preferred political or economic conclusion.

## 10.2 Historical Calibration

Use historical observations from 2000 onward where available.

Calibration targets\:

- GDP and productivity.
- Labor share.
- Real wages.
- Population.
- Fertility.
- Migration.
- Employment.
- Capital concentration.
- Public expenditure.
- Tax revenue.
- Energy consumption.
- Carbon emissions.
- Industrial robot deployment.

## 10.3 Validation

Validation should include\:

**Historical fit**

Can the model reproduce broad historical trends?

**Out-of-sample validation**

Calibrate on an earlier period and compare against a later observed period.

**Structural validation**

Are the equations and accounting identities internally consistent?

**Behavioral validation**

Do agents respond plausibly to economic incentives?

**Extreme-condition validation**

Does the system behave sensibly under\:

- Zero automation.
- Extremely high automation.
- Zero migration.
- Very low fertility.
- Severe energy scarcity.
- Very weak demand.
- Very high capital concentration.

**Conservation and accounting validation**

Ensure that\:

- Population accounting balances.
- Government budgets reconcile.
- Capital stocks evolve correctly.
- Resource consumption does not exceed available supply without explicit imports or depletion.
- Ownership shares sum to 100%.
- Income and output accounts reconcile.
- Transfers are not double-counted as newly produced output.

## 10.4 Sensitivity Analysis

Required methods\:

- Local sensitivity.
- Parameter elasticity.
- One-at-a-time sweeps.
- Morris screening.
- Sobol sensitivity indices.
- Interaction analysis.

Important parameters\:

- AI capability growth.
- Automation substitution elasticity.
- Robot adoption cost.
- Compute concentration.
- Capital taxation.
- Inheritance taxation.
- Union density.
- Employee ownership.
- UBI.
- Public service expenditure.
- Fertility response.
- Migration.
- Consumption propensity.
- Institutional response lag.
- Capital mobility.
- Energy elasticity.
- Resource scarcity.

## 10.5 Monte Carlo Simulation

Each scenario must support multiple stochastic runs.

For each outcome, calculate\:

- Mean.
- Median.
- Standard deviation.
- 5th percentile.
- 25th percentile.
- 75th percentile.
- 95th percentile.
- Probability of crossing defined failure thresholds.

The number of runs must be configurable.

Recommended development targets\:

- MVP: 100–1,000 runs.
- Full model: 1,000–10,000+ runs, depending on complexity and computing resources.

The system must distinguish\:

- Parameter uncertainty.
- Stochastic process uncertainty.
- Structural model uncertainty.
- Scenario uncertainty.

A narrow Monte Carlo interval does not imply high confidence if structural assumptions are uncertain.

---

# 11\. Suggested Data Sources and Missing-Data Handling

## 11.1 Population and Demographics

| Source | Data |
|--------|--------|
| United Nations World Population Prospects | Population, fertility, mortality, age structure |
| World Bank | Demographics, employment, income |
| OECD | Labor force, pensions, migration |

## 11.2 Economic and Distribution Data

| Source | Data |
|--------|--------|
| World Inequality Database | Income and wealth distribution |
| Penn World Table | TFP, capital, productivity |
| ILOSTAT | Wages, employment, labor share |
| OECD National Accounts | GDP, investment, consumption |

## 11.3 AI and Robotics

| Source | Data |
|--------|--------|
| International Federation of Robotics | Robot installations and density |
| Stanford AI Index | AI development, investment, adoption |
| OECD AI Policy Observatory | AI policy and adoption |
| IEA | Data-center energy and electricity demand |

## 11.4 Energy and Resources

| Source | Data |
|--------|--------|
| International Energy Agency | Energy and technology |
| Energy Institute Statistical Review | Energy consumption |
| USGS | Critical minerals |
| UNEP | Resource use and environmental impact |

## 11.5 Government and Institutions

Potential sources\:

- World Bank Worldwide Governance Indicators.
- International IDEA.
- V-Dem.
- IMF Government Finance Statistics.
- OECD Revenue Statistics.
- National statistical agencies.
- National legislation and tax databases.

Institutional indices should be treated as imperfect measurements, not objective measurements of institutional quality.

## 11.6 Missing Data Policy

The simulator must never silently fabricate historical data.

Every variable must include\:

- Source.
- Observation year.
- Geographic coverage.
- Measurement definition.
- Data quality.
- Imputation status.
- Confidence level.

Missing-data strategies\:

1. Use an alternative authoritative source.
2. Interpolate only where statistically defensible.
3. Use regional estimates with explicit uncertainty.
4. Apply scenario assumptions.
5. Use parameter distributions rather than fabricated point estimates.
6. Leave variables missing when no defensible estimate exists.

All imputed data must be clearly marked.

---

# 12\. MVP Scope and Later Extensions

## 12.1 MVP Objective

Build a functioning, auditable simulator that demonstrates the seven-variable evolutionary framework.

The MVP must not attempt to reproduce every detail of the global economy.

It must prioritize\:

- Correct causal architecture.
- Transparent mechanisms.
- Reproducible simulations.
- Scenario comparison.
- Distribution-sensitive outcomes.
- Multi-objective evaluation.

## 12.2 MVP Specifications

(Required MVP scope)

| Component | MVP requirement |
|--------|--------|
| Regions | 3 |
| Sectors | 5 |
| Simulation period | 20–50 years |
| Time step | Annual |
| Core variables | A, R, D, P, Q, C, I |
| Architecture | Simplified SD + ABM |
| Households | At least 4 representative household groups |
| Firms | Representative sectoral firm agents |
| Government | One agent per region |
| Labor organizations | Simplified bargaining agents |
| AI/robotics | Explicit adoption and substitution |
| Distribution | Taxation, UBI, services, unions, ownership |
| Population | Age structure, fertility, mortality, migration |
| Resources | Energy and compute constraints |
| Scenarios | All mandatory presets |
| Outputs | CSV and charts |
| Sensitivity | Parameter sweeps |
| Optimization | Multi-objective Pareto analysis |

## 12.3 Mandatory Adjustable Parameters

The MVP must expose\:

| Parameter | Description |
|--------|--------|
| Capital tax | Taxation of capital income |
| Inheritance tax | Taxation of inherited wealth |
| UBI | Universal transfer amount |
| Union density | Union membership coverage |
| Automation elasticity | Labor–automation substitution |
| Fertility rate | Initial fertility and response parameters |
| Migration | Net migration or restrictions |
| AI capability growth | AI capability scenario growth |
| Consumption propensity | Household MPC |
| Public services | Public expenditure allocation |
| Employee ownership | Share of productive equity |
| Capital mobility | Relocation responsiveness |
| Institutional lag | Policy implementation delay |
| Energy constraint | Available energy supply |

## 12.4 Recommended Technology Stack

**Core engine**

- Python 3.12+.
- NumPy.
- SciPy.
- pandas.
- Mesa or a custom lightweight ABM engine.
- SALib for sensitivity analysis.

**Data**

- Parquet.
- CSV.
- JSON.
- SQLite for local experiment metadata.

**Visualization**

- Plotly.
- Streamlit for the initial interface.

**Testing**

- pytest.
- Hypothesis for property-based tests.
- Deterministic random seeds.

**Architecture principle**

The simulation engine must remain independent of the user interface.

The same simulation must be executable through\:

- Python API.
- Command-line interface.
- Web interface.
- Batch experiment runner.

## 12.5 Later Extensions

Version 2\:

- 6–10 regions.
- Ten economic sectors.
- More detailed household agents.
- International trade.
- Capital flows.
- Migration networks.
- Financial markets.
- Detailed public pension systems.

Version 3\:

- Endogenous technological innovation.
- Multiple competing AI providers.
- Compute markets.
- Detailed robot manufacturing.
- Public and private investment funds.
- Political coalition formation.
- More detailed institutional evolution.
- Climate feedback.

Version 4\:

- More granular demographic modeling.
- Household lifecycle behavior.
- International geopolitical competition.
- Strategic AI infrastructure ownership.
- Endogenous institutional transitions.
- Intergenerational wealth transmission.
- Advanced uncertainty and robustness analysis.

These extensions must preserve the original seven-variable architecture.

---

# 13\. UI, API, and Output Format

## 13.1 Main Interface

The interface should contain the following sections.

1. Global overview.
2. Seven-variable system explorer.
3. Scenario configuration.
4. Population and labor market.
5. AI and robotics.
6. Distribution and ownership.
7. Productivity and consumption.
8. Institutions and governance.
9. Resources and sustainability.
10. Multi-objective comparison.
11. Sensitivity analysis.
12. Experiment history.

## 13.2 Scenario Configuration

Users must be able to\:

- Select a predefined scenario.
- Duplicate an existing scenario.
- Change individual parameters.
- Combine scenario assumptions.
- Save configurations.
- Compare configurations.
- Export configuration files.

Every scenario must retain a complete parameter snapshot.

## 13.3 Simulation API

Proposed interface\:

```
POST /api/simulations

GET /api/simulations/{simulation_id}

GET /api/simulations/{simulation_id}/results

POST /api/experiments

GET /api/experiments/{experiment_id}

GET /api/scenarios

POST /api/scenarios

GET /api/pareto-frontier

GET /api/sensitivity-analysis

GET /api/exports/{simulation_id}
```



These are proposed API contracts, not implementation requirements for the MVP.

## 13.4 Output Data Schema

Every observation must contain\:

```
simulation_id
scenario_id
run_id
year
region_id
sector_id
agent_group_id
variable_name
value
unit
data_source
variable_class
uncertainty
```



The storage layer should support both long-form and analytical wide-form exports.

## 13.5 Export Formats

Required\:

- CSV.
- JSON.
- PNG.
- SVG.

Later\:

- Parquet.
- Excel.
- PDF reports.
- Reproducible experiment bundles.

## 13.6 Reproducibility

Each simulation must record\:

- Model version.
- Parameter configuration.
- Random seed.
- Initial conditions.
- Data version.
- Scenario identifier.
- Execution timestamp.
- Number of runs.
- Calibration configuration.

A saved simulation must be reproducible using the same model version, data, parameters, and random seed.

---

# 14\. Ethics, Limitations, and Disclaimers

## 14.1 Political Neutrality

The simulator must not encode a preferred political or economic system as the inevitable endpoint.

It must support the comparative evaluation of\:

- Private ownership.
- Public ownership.
- Employee ownership.
- Cooperative ownership.
- Mixed ownership.
- Different taxation structures.
- Different welfare arrangements.
- Different labor institutions.

Every configuration must face equivalent accounting, resource, and economic constraints.

## 14.2 No Predetermined Population Threshold

The model must not claim that a particular population size guarantees\:

- Universal welfare.
- Economic abundance.
- Institutional stability.
- The disappearance of poverty.
- The disappearance of work.
- The emergence of a particular economic system.

Population effects must be explained through explicit mechanisms.

## 14.3 Human Welfare

GDP, productivity, and capital accumulation are not sufficient measures of success.

The model must account for\:

- Material living standards.
- Economic security.
- Leisure.
- Access to healthcare.
- Education.
- Housing.
- Social mobility.
- Environmental quality.
- Institutional accountability.

## 14.4 Human Agency

Human workers must not be modeled as passive economic inputs.

Workers and households possess\:

- Political agency.
- Collective organization.
- Migration choices.
- Consumption preferences.
- Education decisions.
- Bargaining power.
- Adaptation strategies.

Governments, firms, and capital owners must also possess different incentives and constraints.

## 14.5 Limitations

The model will remain sensitive to\:

- Unknown future technological capabilities.
- Difficult-to-estimate substitution elasticities.
- Institutional measurement limitations.
- Behavioral assumptions.
- Political uncertainty.
- International shocks.
- Resource discoveries.
- Structural economic changes.

The model should expose these uncertainties instead of hiding them behind precise-looking numerical outputs.

---

# 15\. Milestones and Acceptance Criteria

## Phase 1 — Theoretical Framework

Deliverables\:

- Formal seven-variable model.
- Causal loop diagrams.
- Variable definitions.
- Accounting identities.
- Equation documentation.
- Assumption registry.

Acceptance\:

- All seven core variables are independently represented.
- All mandatory feedback loops are documented.
- No predetermined institutional endpoint exists.
- All variables have defined units and classifications.

## Phase 2 — MVP Simulation Engine

Deliverables\:

- Annual simulation engine.
- Three-region model.
- Five-sector model.
- Population accounting.
- AI capability model.
- Robot adoption model.
- Production model.
- Distribution model.
- Fiscal model.
- Consumption model.

Acceptance\:

- All seven core variables evolve during simulation.
- At least four feedback loops operate dynamically.
- Population and fiscal accounts reconcile.
- Automation gains have explicit ownership.
- Consumption affects aggregate demand.
- Institutional change has costs and delays.

## Phase 3 — Agent-Based Mechanisms

Deliverables\:

- Household agents.
- Worker agents.
- Firm agents.
- Government agents.
- Labor organizations.
- Capital owners.
- Simplified financial agents.

Acceptance\:

- Agents make decisions based on documented rules.
- Capital relocation is possible.
- Workers can organize and retrain.
- Firms can automate, outsource, relocate, and lobby.
- Government responses depend on constraints.
- Agent decisions influence aggregate state variables.

## Phase 4 — Scenario Engine

Deliverables\:

- All 12 mandatory scenarios.
- Counterfactual experiments.
- Parameter overrides.
- Experiment snapshots.
- Stochastic simulation support.

Acceptance\:

- Identical technology paths can be compared across different ownership regimes.
- Identical institutional regimes can be compared across different population paths.
- Scenarios can be combined without unintended parameter overwrites.
- Every experiment is reproducible.

## Phase 5 — Evaluation and Visualization

Deliverables\:

- Seven-variable dashboard.
- Distribution dashboard.
- Population dashboard.
- Resource dashboard.
- Pareto frontier.
- Sensitivity analysis.
- CSV exports.

Acceptance\:

- All required indicators are available.
- Vulnerable groups are independently evaluated.
- Pareto comparisons work across scenarios.
- Weighted scores are optional.
- Uncertainty intervals are displayed.
- Results can be exported.

## Phase 6 — Validation and Research Readiness

Deliverables\:

- Historical calibration.
- Structural tests.
- Extreme-condition tests.
- Sensitivity reports.
- Model limitation documentation.
- Reproducibility documentation.

Acceptance\:

- Accounting identities pass automated tests.
- No silent missing-data substitution.
- No deterministic future-year predictions.
- Major hypotheses have testable outputs.
- Results are robustly documented against parameter changes.

---

# 16\. Risk List: Model Bias, Parameter Manipulation, False Certainty, and Political Misuse

| Risk | Description | Mitigation |
|--------|--------|--------|
| R1: Ideological bias | Equations favor a particular economic system | Transparent mechanisms and competing scenarios |
| R2: Parameter manipulation | Parameters are selected to produce desired conclusions | Versioned parameter sets and sensitivity reports |
| R3: False certainty | Simulation outputs are mistaken for predictions | Uncertainty intervals and explicit limitations |
| R4: Aggregation bias | Average welfare hides vulnerable populations | Distribution-sensitive indicators |
| R5: Technological determinism | AI capability is treated as equivalent to deployment | Separate capability, feasibility, adoption, and utilization |
| R6: Demographic determinism | Population decline is assumed to produce a predetermined outcome | Explicit demographic and institutional mechanisms |
| R7: Institutional determinism | Policy changes are assumed to occur automatically | Endogenous political processes and transition costs |
| R8: Resource omission | Energy and material constraints are ignored | Physical resource accounting |
| R9: Behavioral oversimplification | Agents behave as perfectly rational optimizers | Bounded rationality and heterogeneous agents |
| R10: International omission | Capital and technology are treated as geographically fixed | Regional trade, migration, and capital flows |
| R11: Measurement bias | Institutional and welfare indicators are incomplete | Multiple indicators and source documentation |
| R12: Model overfitting | Historical calibration creates misleading future scenarios | Out-of-sample validation and structural uncertainty |
| R13: Political misuse | Results are used to justify coercive policies | Transparent assumptions, subgroup impacts, and ethical safeguards |
| R14: Ecological underestimation | Productivity growth hides resource depletion | Resource constraints and sustainability indicators |
| R15: Distributional double counting | Transfers and public services are counted as additional production | Consistent national accounting |
| R16: Path-dependence omission | Different historical trajectories are treated as equivalent | Historical initialization and institutional state variables |

## 16.1 Mandatory Transparency Requirements

Every simulation result must be traceable to\:

1. Initial conditions.
2. Parameter values.
3. Scenario assumptions.
4. Agent decision rules.
5. Structural equations.
6. Random seed.
7. Data sources.
8. Uncertainty assumptions.

Users must be able to inspect why a particular result occurred.

The simulator must not generate unexplained conclusions.

---

# Final Project Definition and Acceptance Principle

The Earth Distribution–AI–Robotics–Population–Productivity–Consumption–Institutions Evolutionary Simulator is a conditional, multi-region economic and institutional evolution model.

Its purpose is not to determine whether humanity will inevitably transition to UBI, public ownership, post-work society, or another economic arrangement.

Its purpose is to investigate the mechanisms and conditions under which different outcomes become economically feasible, politically sustainable, environmentally constrained, or institutionally unstable.

The central analytical framework is\:

\[
\boxed{
(A,R,P,Q,C,D,I)
\longrightarrow
\text{Economic and Institutional Evolution}
}
\]

The final evaluation must answer three questions for every scenario\:

1. **Under what conditions does the outcome emerge?**
2. **Through which economic, demographic, technological, and institutional mechanisms does it emerge?**
3. **Which populations benefit, which populations are harmed, and what trade-offs arise?**

The project succeeds when it can demonstrate, transparently and reproducibly, how different assumptions produce different evolutionary trajectories, identify which mechanisms explain those differences, and establish which conclusions remain robust under uncertainty.

**The model must discover conditional outcomes, not encode a predetermined future.**