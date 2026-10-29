# Spec Delta

## Purpose

Gives students a short, optional self-reflection test of their vocational inclinations and turns the result into suggested interest spheres, as a guide and not a diagnosis.

## ADDED Requirements

### Requirement: Forced-choice test
The system SHALL offer a test of between 12 and 20 questions, each asking the student to choose one of two activities, covering five types: person-nature, person-technology, person-person, person-sign system and person-artistic image.

#### Scenario: Answering
- **WHEN** the student chooses one activity in a question
- **THEN** the next question is shown and the choice is added to the corresponding type's score

#### Scenario: Coverage
- **WHEN** the question set is analysed
- **THEN** every type appears equally often among the options

### Requirement: Result profile
The system SHALL calculate a score for each of the five types and SHALL present the two highest types, showing both when they tie.

#### Scenario: Clear leader
- **WHEN** one type has the highest score
- **THEN** it is shown first with the second highest type after it

#### Scenario: Tie
- **WHEN** two types share the highest score
- **THEN** both are shown as leading types

### Requirement: Mapping to interest spheres
The system SHALL map each type to suggested interest spheres and fields of study, and SHALL add suggested spheres to the profile only after the student confirms them.

#### Scenario: Confirmation
- **WHEN** the test suggests the sphere "IT"
- **THEN** it is added to the profile only after the student accepts the suggestion

### Requirement: Optional with honest framing
The system SHALL make the test optional and SHALL state in the result that it is a guide for reflection and not a diagnosis or a decision.

#### Scenario: Skipped test
- **WHEN** the student skips the test
- **THEN** the rest of the service works fully using manually chosen spheres

#### Scenario: Result text
- **WHEN** the result is shown
- **THEN** it includes a sentence stating that it is a guide and not a diagnosis

### Requirement: Retake and keep result in browser
The system SHALL let the student retake the test, and SHALL keep the result only in the browser.

#### Scenario: Retake
- **WHEN** the student presses "Пройти ещё раз"
- **THEN** earlier answers are cleared and the new result replaces the old one
