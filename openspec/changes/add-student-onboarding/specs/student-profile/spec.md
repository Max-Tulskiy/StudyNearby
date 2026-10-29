# Spec Delta

## Purpose

Collects the facts about a student that are needed to recommend institutions and estimate admission chances, in a light guided flow, and keeps them only in the student's browser.

## ADDED Requirements

### Requirement: Guided one-question-per-screen flow
The system SHALL collect the profile in a wizard that shows one question per screen with a progress indicator, SHALL allow going back, and SHALL allow skipping any question.

#### Scenario: Skip
- **WHEN** the student presses "Пропустить" on a question
- **THEN** the wizard moves on and the answer remains empty

#### Scenario: Go back
- **WHEN** the student presses back
- **THEN** the previous question is shown with its earlier answer

### Requirement: Profile contents
The system SHALL collect: the student's status (grade 8-9, grade 10-11, graduate of this year, earlier graduate), desired level (university, college, undecided), exam subjects with scores, certificate average, individual achievements, interest spheres, priorities and willingness to relocate.

#### Scenario: Priorities
- **WHEN** the student reaches the priorities step
- **THEN** they can choose budget only, dormitory needed, study forms and a maximum yearly tuition

#### Scenario: Willingness to relocate
- **WHEN** the student reaches the relocation step
- **THEN** they can choose only own city, own region, nearby regions or all Russia

### Requirement: Exams taken versus planned
The system SHALL distinguish exam results already obtained from planned exams with expected scores, and SHALL label expected scores as expected wherever they are used.

#### Scenario: Taken exam
- **WHEN** the student marks mathematics as taken and enters 78
- **THEN** the profile stores 78 as an actual result

#### Scenario: Planned exam
- **WHEN** the student marks physics as planned and enters 70
- **THEN** the profile stores 70 as an expected result

#### Scenario: No score
- **WHEN** the student marks a subject as planned without a score
- **THEN** the subject counts for eligibility but not for chance calculation

### Requirement: Input validation
The system SHALL accept exam scores from 0 to 100 inclusive, a certificate average from 3.0 to 5.0 inclusive, and SHALL show a Russian explanation for out-of-range input.

#### Scenario: Out of range score
- **WHEN** the student enters 105 for an exam
- **THEN** the value is rejected with a message stating that scores range from 0 to 100

#### Scenario: Certificate average
- **WHEN** the student enters 4.6
- **THEN** the value is accepted

### Requirement: Individual achievements
The system SHALL let the student mark individual achievements from a fixed list and SHALL cap the extra points they contribute at the maximum allowed by the admission rules, initially 10 points.

#### Scenario: Several achievements
- **WHEN** the selected achievements would add more than 10 points
- **THEN** the profile counts 10 points

### Requirement: Browser-only storage
The system SHALL keep the profile only in the student's browser storage and SHALL send profile values to the server only as parameters of a request that computes results, without the server storing them.

#### Scenario: Server inspection
- **WHEN** the server database and logs are inspected after a recommendation request
- **THEN** no profile values are found in them

### Requirement: Resume and reset
The system SHALL restore progress when the student returns in the same browser and SHALL provide an action that deletes all profile data.

#### Scenario: Resume
- **WHEN** the student closes the page in the middle of the wizard and reopens it
- **THEN** the wizard resumes at the same step with earlier answers

#### Scenario: Reset
- **WHEN** the student chooses "Удалить мои данные" and confirms
- **THEN** all profile data is removed from the browser

### Requirement: Sensitive data excluded
The system SHALL NOT ask for the student's name, school, contact details, health information or entitlement categories.

#### Scenario: Wizard review
- **WHEN** the list of all wizard questions is inspected
- **THEN** none requests name, school, contact details, health information or entitlement categories
