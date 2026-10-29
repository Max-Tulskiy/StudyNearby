# Spec Delta

## Purpose

Selects and ranks programmes that fit a student's exams, level, interests, priorities and location, and explains each suggestion in plain language.

## ADDED Requirements

### Requirement: Exam-based eligibility
The system SHALL treat a programme as eligible when, for every exam group of the programme, the student has taken or planned at least one subject of that group.

#### Scenario: Alternative subject
- **WHEN** a programme requires Russian, mathematics, and physics or informatics, and the student has Russian, mathematics and informatics
- **THEN** the programme is eligible

#### Scenario: Missing group
- **WHEN** the student has Russian and mathematics only
- **THEN** the programme is not eligible and the missing group "физика или информатика" is reported

### Requirement: Minimum subject scores
The system SHALL treat a programme as not admissible when a known score of the student in a required subject is below that subject's minimum for the programme.

#### Scenario: Below minimum
- **WHEN** the student's informatics score is 38 and the programme's minimum is 40
- **THEN** the programme is shown as not admissible with the reason "ниже минимального балла по информатике"

#### Scenario: Unknown score
- **WHEN** the student's score is unknown
- **THEN** the minimum is not applied and the programme is not excluded

### Requirement: Entry level matching
The system SHALL offer programmes whose entry level matches the student's status, so that students after grade 9 receive college programmes admitted after grade 9, and students after grade 11 receive both university and college programmes admitted after grade 11.

#### Scenario: Grade 9 student
- **WHEN** the student's status is grade 8-9
- **THEN** only programmes admitted after grade 9 are suggested

#### Scenario: Desired level
- **WHEN** a grade 11 student chose "университет"
- **THEN** only university programmes are suggested

### Requirement: Programmes without exams
The system SHALL treat programmes admitted by certificate average as eligible for any student of the matching entry level.

#### Scenario: College without exams
- **WHEN** a college programme has no exam groups
- **THEN** it is eligible for a student after grade 9 and its comparison uses the certificate average

### Requirement: Priorities respected
The system SHALL exclude programmes that violate the student's stated priorities: budget only, dormitory needed, study form and maximum tuition, and SHALL limit results to the chosen relocation scope.

#### Scenario: Budget only
- **WHEN** the student chose "только бюджет"
- **THEN** programmes without budget places are excluded

#### Scenario: Own region only
- **WHEN** the student is willing to study only in the own region
- **THEN** programmes in other regions are excluded

### Requirement: Ranking
The system SHALL rank suggestions by a combination of admission chance category when available, proximity tier and match with the student's interest spheres, and SHALL let the student switch the primary order between "по шансу", "по близости" and "по интересам".

#### Scenario: Default order
- **WHEN** the student opens the results with chances available
- **THEN** programmes with higher chance categories come first, then nearer ones, then better interest matches

#### Scenario: Switch order
- **WHEN** the student selects "по близости"
- **THEN** results are ordered by proximity tier first

### Requirement: Explanations
The system SHALL show for every suggested programme the reasons for the suggestion.

#### Scenario: Reasons shown
- **WHEN** a programme is suggested
- **THEN** its card lists reasons such as "есть все нужные экзамены", "в твоём регионе", "подходит к интересу: IT"

### Requirement: Partial profile
The system SHALL still produce suggestions when parts of the profile are missing, using only the available information and telling the student what would improve the result.

#### Scenario: No scores
- **WHEN** the student gave subjects but no scores
- **THEN** suggestions are produced by eligibility only, without chance categories, and a hint explains that adding scores enables chances

### Requirement: Nothing found guidance
The system SHALL, when no programme matches, name the constraint that removed most candidates and offer to relax it.

#### Scenario: Over-restricted profile
- **WHEN** the combination of "только бюджет" and "только мой город" leaves no programme
- **THEN** the page offers to include the region or non-budget places and shows how many programmes each relaxation would add

### Requirement: Stateless computation
The system SHALL compute recommendations from the request parameters without storing the request or its result.

#### Scenario: Persistence check
- **WHEN** a recommendation request completes
- **THEN** no profile-derived record exists in the database
