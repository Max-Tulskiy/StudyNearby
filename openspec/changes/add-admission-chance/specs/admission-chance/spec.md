# Spec Delta

## Purpose

Estimates how likely a student is to be admitted to a budget place of a programme this year from the programme's earlier passing scores, and presents the estimate transparently with its limits.

## ADDED Requirements

### Requirement: Student score
The system SHALL compute the student's score for a programme as the sum, over the programme's exam groups, of the highest score among the student's subjects in the group, plus individual-achievement points capped at 10.

#### Scenario: Best subject in a group
- **WHEN** the group is "физика или информатика" and the student has physics 60 and informatics 75
- **THEN** 75 is used for that group

#### Scenario: Achievements
- **WHEN** the student has 4 achievement points and exam sum 210
- **THEN** the student's score is 214

### Requirement: Chance only with known scores
The system SHALL compute a chance only when the student has a score for every exam group of the programme (or a certificate average for programmes admitted by certificate).

#### Scenario: Missing group score
- **WHEN** the student has no score for one group
- **THEN** no chance is calculated for that programme and the card says which score is missing

### Requirement: Forecast of the passing score
The system SHALL forecast this year's passing score as a weighted average of the available yearly passing scores of up to the last five years, giving newer years greater weight.

#### Scenario: Three years of history
- **WHEN** passing scores for the last three years are 200, 210 and 220 (oldest to newest)
- **THEN** the forecast lies between 205 and 220 and is closer to 220 than a plain average of 210

### Requirement: Uncertainty and probability
The system SHALL estimate the spread of the forecast as the standard deviation of the yearly passing scores, never less than 5 points, and SHALL calculate the chance as the probability that a normally distributed passing score does not exceed the student's score.

#### Scenario: Equal to forecast
- **WHEN** the student's score equals the forecast
- **THEN** the chance is 50 per cent

#### Scenario: Stable history
- **WHEN** all earlier scores are identical
- **THEN** the spread used is 5 points and not zero

#### Scenario: Scale for certificate averages
- **WHEN** the programme uses certificate averages
- **THEN** the minimum spread is scaled to the 3.0-5.0 range and not 5 points

### Requirement: Chance categories
The system SHALL present the chance as "высокий" above 75 per cent, "средний" from 40 to 75 per cent and "низкий" below 40 per cent, each with a distinct colour and text label.

#### Scenario: High chance
- **WHEN** the calculated chance is 82 per cent
- **THEN** the category "высокий" is shown

#### Scenario: Colour independence
- **WHEN** the result is viewed without colour perception
- **THEN** the category is still readable from its text label

### Requirement: Short history
The system SHALL show only a comparison with last year's passing score, without a percentage, when fewer than two years of passing scores exist, and SHALL show "нет данных" when none exist.

#### Scenario: One year
- **WHEN** only last year's passing score is known
- **THEN** the card states whether the student's score is above or below it and shows no percentage

#### Scenario: No history
- **WHEN** neither a passing score nor an average score of admitted students is known
- **THEN** the card shows "нет данных о прошлых годах" and no chance

### Requirement: Estimate from the average score
The system SHALL, for a programme with no passing score of any year but with average scores of admitted students, forecast from those average scores, SHALL use a spread of at least 15 points (0.3 for certificate averages), and SHALL label the card "оценка по среднему баллу поступивших".

#### Scenario: Only the average is known
- **WHEN** a programme has no passing score and its average score of admitted students is 215
- **THEN** the forecast is based on 215 with a spread of at least 15
- **AND** the card states that the estimate rests on the average score

#### Scenario: Passing scores exist
- **WHEN** a programme has passing scores of earlier years
- **THEN** the average score is not used for the forecast

### Requirement: Below minimum subject score
The system SHALL report "не допускаешься к конкурсу" instead of a chance when the student's score in any required subject is below the programme's minimum.

#### Scenario: Under the minimum
- **WHEN** the student's mathematics score is below the programme minimum
- **THEN** the card shows "не допускаешься к конкурсу" with the subject named

### Requirement: Disclaimer
The system SHALL display next to every chance the statement "Оценка по данным прошлых лет, а не гарантия" and SHALL NOT use wording that promises admission.

#### Scenario: Disclaimer visible
- **WHEN** a chance is shown on any screen
- **THEN** the disclaimer text appears in the same view

### Requirement: History chart with student position
The system SHALL show, for each programme with history, a chart of passing scores and budget places by year with the student's score marked.

#### Scenario: Chart content
- **WHEN** a programme has three years of data
- **THEN** the chart shows three points for passing scores, the budget places per year and a marker for the student's score

#### Scenario: Data provenance
- **WHEN** the chart is displayed
- **THEN** each year's value links to its source and shows its verification status

### Requirement: Deterministic results
The system SHALL return the same result for the same inputs and the same stored data.

#### Scenario: Repeated request
- **WHEN** the same profile values and programme are evaluated twice without data changes
- **THEN** both results are identical

### Requirement: Model evaluation report
The system SHALL include a repeatable evaluation that predicts each past year from the three preceding years and reports forecast error and probability calibration, and a change to the model SHALL be accompanied by a refreshed report.

#### Scenario: Evaluation run
- **WHEN** the evaluation is run on the stored history
- **THEN** it outputs the mean absolute error of the forecast and a calibration score for the probabilities

#### Scenario: Model change
- **WHEN** parameters or the formula of the model are changed
- **THEN** the project check fails until the report in the repository is regenerated
