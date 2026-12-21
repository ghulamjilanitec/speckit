# My First Spec Project Constitution

<!--
SYNC IMPACT REPORT
Version change: Unversioned template -> 1.0.0
Modified principles:
  - PRINCIPLE_1_NAME placeholder -> I. Specification-First
  - PRINCIPLE_2_NAME placeholder -> II. Test-First (NON-NEGOTIABLE)
  - PRINCIPLE_3_NAME placeholder -> III. Integration Testing
  - PRINCIPLE_4_NAME placeholder -> IV. Simplicity and YAGNI
  - PRINCIPLE_5_NAME placeholder -> V. Observability and Versioning
Added sections: Additional Constraints, Development Workflow, Governance rules
Removed sections: None
Follow-up TODOs: None
-->

## Core Principles

### I. Specification-First
Every change MUST start with a written specification under `.specify/` that states
observable behavior, scope, and acceptance criteria. Implementation MUST NOT begin
before the specification is approved.
Rationale: Written specs create a shared, testable contract and prevent drift between
intent and delivered behavior.

### II. Test-First (NON-NEGOTIABLE)
Tests MUST be written and observed failing before implementation. The Red-Green-Refactor
cycle MUST be followed for every change.
Rationale: Failing tests first prove the spec is executable and guard against regressions.

### III. Integration Testing
Integration tests MUST cover contract changes, inter-component communication, and
shared schemas before a change is released.
Rationale: Unit tests alone cannot catch boundary defects; integration tests protect
system behavior across components.

### IV. Simplicity and YAGNI
Implementation MUST include only behavior required by the approved specification.
Speculative abstractions and unused features MUST be omitted.
Rationale: Extra complexity raises maintenance cost and obscures the specified behavior.

### V. Observability and Versioning
Runtime components MUST emit structured logs. Public interfaces MUST follow
MAJOR.MINOR.PATCH versioning, and breaking changes MUST be documented in the spec.
Rationale: Structured logs enable diagnosis; explicit versioning makes compatibility
changes reviewable.

## Additional Constraints

Automation MUST use the PowerShell scripts in `.specify/scripts/powershell/`.
Specifications, plans, and tasks MUST use the Markdown templates in `.specify/templates/`.
Application source files MUST NOT be created without an approved specification.

## Development Workflow

Work MUST proceed through the Spec Kit phases in order: specify, plan, tasks, implement.
Each phase MUST produce its artifact before the next phase starts. Reviews MUST verify
compliance with this constitution and reject unjustified complexity.

## Governance

This constitution supersedes all other project practices. Amendments MUST include a
Sync Impact Report, approval from project maintainers, and a migration plan for affected
specifications and code. All pull requests and reviews MUST verify compliance.
Versioning MUST follow semantic versioning: MAJOR for incompatible governance changes,
MINOR for new principles or material expansions, PATCH for clarifications.

**Version**: 1.0.0 | **Ratified**: 2026-12-21 | **Last Amended**: 2026-12-21
