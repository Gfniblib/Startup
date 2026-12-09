import React, { useEffect, useRef, useState } from 'react';
import './game.css';
import { Alert, Card, Col, OverlayTrigger, Row, Tooltip } from 'react-bootstrap';
import {
  Battle,
  Character,
  Goblin,
  Skeleton,
  Slime,
  createSamplePartyMembers,
  drawBattleScene,
  drawWaitingScreen,
} from './gameComponent';

export function Game({
  playerCharacter,
  isAuthenticated = false,
  onCharacterCreated,
  onCharacterUpdated,
  onCharacterDefeated,
}) {
  const canvasRef = useRef(null);
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState('');
  const [weatherLocation, setWeatherLocation] = useState('namarran-wastes');
  const [battleStarted, setBattleStarted] = useState(false);
  const [battle, setBattle] = useState(null);
  const [currentTurn, setCurrentTurn] = useState(null);
  const [selectingEnemy, setSelectingEnemy] = useState(false);
  const [selectingAlly, setSelectingAlly] = useState(false);
  const [selectingSkill, setSelectingSkill] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [battleMessage, setBattleMessage] = useState('');
  const [battleEnded, setBattleEnded] = useState(false);
  const [battleRevision, setBattleRevision] = useState(0);
  const [, setInitiativeRefresh] = useState(0);
  const [characterDraft, setCharacterDraft] = useState({
    name: '',
    race: '',
    heroClass: '',
    devotion: '',
  });

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (context && playerCharacter) {
      drawWaitingScreen(context);
    }
  }, [playerCharacter]);

  useEffect(() => {
    if (!playerCharacter) {
      setBattleStarted(false);
      setBattle(null);
      setCurrentTurn(null);
      setSelectingEnemy(false);
      setSelectingAlly(false);
      setSelectingSkill(false);
      setSelectedSkill(null);
      setBattleEnded(false);
      setBattleMessage('');
    }
  }, [playerCharacter]);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (context && battleStarted && battle) {
      drawBattleScene(context, battle);
    }
  }, [battleStarted, battle, battleRevision, currentTurn]);

  useEffect(() => {
    if (!battleStarted || !battle || currentTurn || battleEnded) {
      return;
    }

    const actor = battle.tick();
    setCurrentTurn(actor);
    setInitiativeRefresh((revision) => revision + 1);
  }, [battleStarted, battle, currentTurn, battleEnded]);

  useEffect(() => {
    if (
      !battleStarted
      || !battle
      || !currentTurn
      || !battle.enemies.includes(currentTurn)
      || battleEnded
    ) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      const targets = battle.playerCharacters.filter((character) => character.currentHp > 0);
      if (targets.length > 0) {
        const target = targets[Math.floor(Math.random() * targets.length)];
        const damage = battle.attack(currentTurn, target);
        setBattleMessage(
          `${currentTurn.name} dealt ${damage.toFixed(2)} damage to ${target.name}.`
        );
        setBattleRevision((revision) => revision + 1);
      }

      finishTurn();
    }, 500);

    return () => window.clearTimeout(timer);
  }, [battleStarted, battle, currentTurn, battleEnded]);

  useEffect(() => {
    let isMounted = true;

    async function loadWeather() {
      try {
        const response = await fetch(`/api/weather?location=${weatherLocation}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.msg || 'Weather is currently unavailable.');
        }
        if (isMounted) {
          setWeather(data);
          setWeatherError('');
        }
      } catch (error) {
        if (isMounted) {
          setWeatherError(error instanceof Error ? error.message : 'Weather is currently unavailable.');
        }
      }
    }

    loadWeather();
    const interval = window.setInterval(loadWeather, 60 * 60 * 1000);
    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
  }, [weatherLocation]);

  function createCharacter(event) {
    event.preventDefault();
    const character = new Character(
      characterDraft.name.trim(),
      characterDraft.heroClass,
      characterDraft.race
    );
    character.devotion = characterDraft.devotion;
    onCharacterCreated(character);
  }

  function updateCharacterDraft(event) {
    const { name, value } = event.target;
    setCharacterDraft((currentDraft) => ({
      ...currentDraft,
      [name]: value,
    }));
  }

  async function startBattle(location) {
    const context = canvasRef.current?.getContext('2d');
    if (!context) {
      return;
    }

    setWeatherLocation(location);
    let battleWeather = null;
    try {
      const response = await fetch(`/api/weather?location=${location}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.msg || 'Weather is currently unavailable.');
      }
      battleWeather = data;
      setWeather(data);
      setWeatherError('');
    } catch (error) {
      setWeatherError(
        error instanceof Error ? error.message : 'Weather is currently unavailable.'
      );
    }

    let partyLoadMessage = '';
    let databaseCompanions = [];
    if (isAuthenticated) {
      try {
        const response = await fetch('/api/characters/alive', {
          credentials: 'same-origin',
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.msg || 'Unable to load living characters.');
        }
        if (!Array.isArray(data)) {
          throw new Error('The living character list was invalid.');
        }

        const companions = data
          .filter((savedCharacter) => !isSameCharacter(savedCharacter, playerCharacter))
          .map(restorePartyMember);
        const playerLevel = Number(playerCharacter.level) || 1;
        const nearbyCompanions = companions.filter(
          (companion) => Math.abs(Number(companion.level) - playerLevel) <= 2
        );
        const matchingLevel = shuffleCharacters(
          nearbyCompanions.filter((companion) => Number(companion.level) === playerLevel)
        );
        const otherLevels = shuffleCharacters(
          nearbyCompanions.filter((companion) => Number(companion.level) !== playerLevel)
        );
        databaseCompanions = [...matchingLevel, ...otherLevels].slice(0, 3);
      } catch (error) {
        const message = error instanceof Error
          ? error.message
          : 'Unable to load living characters.';
        partyLoadMessage = `${message} Using premade companions.`;
      }
    }

    const premadeCompanions = createSamplePartyMembers(playerCharacter.level)
      .slice(0, 3 - databaseCompanions.length);
    const partyCompanions = [...databaseCompanions, ...premadeCompanions];

    playerCharacter.initiative = 0;

    // TODO base enemies off of player strength and location
    const enemyTypes = [
      { EnemyType: Goblin, displayName: 'goblin' },
      { EnemyType: Skeleton, displayName: 'skeleton' },
      { EnemyType: Slime, displayName: 'slime' },
    ];
    const enemyCounts = new Map();
    const battle = new Battle({
      environment: location,
      weather: battleWeather,
      playerCharacters: [
        playerCharacter,
        ...partyCompanions,
      ],
      enemies: Array.from({ length: 4 }, () => {
        const { EnemyType, displayName } = enemyTypes[
          Math.floor(Math.random() * enemyTypes.length)
        ];
        const count = (enemyCounts.get(displayName) ?? 0) + 1;
        enemyCounts.set(displayName, count);
        return new EnemyType(`${displayName} ${count}`);
      }),
    });

    setBattle(battle);
    setBattleMessage(partyLoadMessage);
    setBattleEnded(false);
    setSelectingSkill(false);
    setSelectingAlly(false);
    setSelectedSkill(null);
    setBattleStarted(true);
  }

  async function resolveBattleOutcome() {
    const livingPlayers = battle.playerCharacters.filter((character) => character.currentHp > 0);
    const livingEnemies = battle.enemies.filter((enemy) => enemy.currentHp > 0);

    if (livingPlayers.length === 0) {
      battle.currentTurn = null;
      if (await onCharacterDefeated(playerCharacter, 'dead')) {
        setBattleStarted(false);
        setBattle(null);
        setBattleEnded(false);
        setBattleMessage('');
      } else {
        setBattleMessage(
          `${playerCharacter.name} was defeated and added to the leaderboard, but their saved character could not be deleted.`
        );
        setBattleEnded(true);
      }
      setCurrentTurn(null);
      return true;
    }

    if (livingEnemies.length === 0) {
      battle.currentTurn = null;
      const earnedXp = battle.enemies.reduce((total, enemy) => total + enemy.xpValue, 0);
      playerCharacter.xp = (playerCharacter.xp ?? 0) + earnedXp;

      let levelsGained = 0;
      let xpToNextLevel = playerCharacter.xpToNextLevel
        ?? 100 * (playerCharacter.level ?? 1) ** 1.2;
      while (playerCharacter.xp >= xpToNextLevel) {
        playerCharacter.xp -= xpToNextLevel;
        playerCharacter.level = (playerCharacter.level ?? 1) + 1;
        xpToNextLevel = 100 * playerCharacter.level ** 1.2;
        [
          ['str', 'strChance'],
          ['con', 'conChance'],
          ['dex', 'dexChance'],
          ['int', 'intChance'],
          ['wil', 'wilChance'],
          ['spd', 'spdChance'],
          ['hp', 'hpChance'],
          ['mp', 'mpChance'],
        ].forEach(([stat, chanceStat]) => {
          if (Math.random() * 100 < (playerCharacter[chanceStat] ?? 0)) {
            playerCharacter[stat] += 1;
            if (stat === 'hp') {
              playerCharacter.currentHp += 10;
            } else if (stat === 'mp') {
              playerCharacter.currentMp += 3;
            }
          }
        });
        levelsGained += 1;
      }
      playerCharacter.xpToNextLevel = xpToNextLevel;
      playerCharacter.refreshSkills();

      battle.playerCharacters.forEach((character) => {
        character.currentHp = character.hp;
        character.currentMp = character.mp;
        character.initiative = 0;
        character.isDefending = false;
      });

      onCharacterUpdated(playerCharacter);
      setBattleMessage(
        `${playerCharacter.name} earned ${earnedXp} XP${levelsGained > 0
          ? ` and gained ${levelsGained} level${levelsGained === 1 ? '' : 's'}`
          : ''}.`
      );
      setBattleEnded(true);
      setCurrentTurn(null);
      return true;
    }

    return false;
  }

  async function finishTurn() {
    battle.finishTurn();
    setSelectingEnemy(false);
    setSelectingAlly(false);
    setSelectingSkill(false);
    setSelectedSkill(null);
    setInitiativeRefresh((revision) => revision + 1);

    if (await resolveBattleOutcome()) {
      return;
    }

    setCurrentTurn(battle.currentTurn);
  }

  function attackEnemy(enemy) {
    if (!currentTurn || !battle.playerCharacters.includes(currentTurn)) {
      return;
    }

    const damage = battle.attack(currentTurn, enemy);
    setBattleMessage(
      `${currentTurn.name} dealt ${damage.toFixed(2)} damage to ${enemy.name}.`
    );
    setBattleRevision((revision) => revision + 1);
    finishTurn();
  }

  function selectSkill(skill) {
    if (!currentTurn || !battle.playerCharacters.includes(currentTurn)) {
      return;
    }

    if (currentTurn.currentMp < skill.mpCost) {
      setBattleMessage(`${currentTurn.name} does not have enough MP to use ${skill.name}.`);
      setSelectingSkill(false);
      return;
    }

    setSelectedSkill(skill);
    setSelectingSkill(false);

    if (
      skill.target === 'allEnemies'
      || skill.target === 'allAllies'
      || skill.target === 'randomEnemies'
    ) {
      useSelectedSkill(skill);
    } else if (skill.target === 'ally') {
      setSelectingAlly(true);
    } else {
      setSelectingEnemy(true);
    }
  }

  function useSelectedSkill(skill, target = null) {
    const message = battle.useSkill(currentTurn, skill.id, target);
    setBattleMessage(message);
    setBattleRevision((revision) => revision + 1);
    finishTurn();
  }

  function defend() {
    if (!currentTurn || !battle.playerCharacters.includes(currentTurn)) {
      return;
    }

    currentTurn.isDefending = true;
    setBattleMessage(`${currentTurn.name} is defending and will take 50% damage until their next turn.`);
    setBattleRevision((revision) => revision + 1);
    finishTurn();
  }

  async function retryCharacterDeletion() {
    if (await onCharacterDefeated(playerCharacter, 'dead')) {
      setBattleStarted(false);
      setBattle(null);
      setBattleEnded(false);
      setBattleMessage('');
    }
  }

  if (!playerCharacter) {
    const choiceGroups = [
      { key: 'race', legend: 'Choose your people', options: ['Elf', 'Dwarf', 'Human'] },
      { key: 'heroClass', legend: 'Choose your class', options: ['Warrior', 'Mage', 'Cleric', 'Ranger'] },
      { key: 'devotion', legend: 'Choose your devotion', options: ['Cloud', 'Wind', 'Sun', 'Rain'] },
    ];

    return (
      <Card as="section" className="content-section character-creation">
        <h2>Create your character</h2>
        <p>Choose who you are before entering the battle.</p>
        <form onSubmit={createCharacter}>
          <label className="form-label" htmlFor="character-name">Character name</label>
          <input
            className="form-control character-name-input"
            id="character-name"
            name="name"
            type="text"
            value={characterDraft.name}
            onChange={updateCharacterDraft}
            pattern=".*\S.*"
            maxLength={24}
            title="Enter at least one non-space character."
            autoComplete="off"
            required
          />

          {choiceGroups.map(({ key, legend, options }) => (
            <fieldset className="character-choice-group" key={key}>
              <legend>{legend}</legend>
              <div className="character-choice-grid">
                {options.map((option, index) => {
                  const id = `${key}-${option.toLowerCase()}`;
                  const selected = characterDraft[key] === option;

                  return (
                    <label
                      className={`character-option${selected ? ' selected' : ''}`}
                      htmlFor={id}
                      key={option}
                    >
                      <input
                        className="form-check-input"
                        id={id}
                        name={key}
                        type="radio"
                        value={option}
                        checked={selected}
                        onChange={updateCharacterDraft}
                        required={index === 0}
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <button className="btn btn-primary" type="submit">Create character</button>
        </form>
      </Card>
    );
  }

  function restorePartyMember(savedCharacter) {
    const character = new Character(
      savedCharacter.name,
      savedCharacter.heroClass,
      savedCharacter.race
    );
    Object.assign(character, savedCharacter, {
      initiative: 0,
      initiativeTieBreaker: Math.random(),
      isDefending: false,
    });
    character.refreshSkills();
    return character;
  }

  function shuffleCharacters(characters) {
    const shuffled = [...characters];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
  }

  function isSameCharacter(candidate, playerCharacter) {
    if (candidate._id && playerCharacter._id) {
      return String(candidate._id) === String(playerCharacter._id);
    }

    return candidate.name === playerCharacter.name
      && candidate.heroClass === playerCharacter.heroClass
      && candidate.race === playerCharacter.race;
  }

  return (
    <div>
      <Row className="gy-3 gx-lg-3 gy-lg-3 game-layout">
        <Col xs={12}>
          <div className="game-canvas-container">
            <canvas
              ref={canvasRef}
              className="game-canvas"
              width="960"
              height="540"
              aria-label="Battle scene. Waiting for battle to begin."
            />
            {battleStarted && battle && (
              <div className="battle-action-panel">
                <p className="battle-action-prompt" aria-live="polite">
                  {battleEnded
                    ? 'Battle complete'
                    : selectingAlly
                      ? `Choose a teammate for ${selectedSkill?.name}.`
                    : selectingEnemy
                      ? selectedSkill
                        ? `Choose an enemy for ${selectedSkill.name}.`
                        : 'Select an enemy to attack.'
                    : selectingSkill
                      ? `${currentTurn?.name}'s skills`
                      : currentTurn && battle.playerCharacters.includes(currentTurn)
                        ? `${currentTurn.name}'s actions`
                        : currentTurn
                          ? `${currentTurn.name} is taking a turn`
                          : 'Waiting for a turn'}
                </p>
                {battleMessage && (
                  <p className="battle-action-prompt" role="status">{battleMessage}</p>
                )}
                {battleEnded ? (
                  playerCharacter.currentHp > 0
                    ? (
                      <div className="battle-location-buttons">
                        <button className="battle-action-button" type="button" onClick={() => startBattle('namarran-wastes')}>
                          Namarran Wastes
                        </button>
                        <button className="battle-action-button" type="button" onClick={() => startBattle('barren-peaks')}>
                          Barren Peaks
                        </button>
                      </div>
                    )
                    : (
                      <button className="battle-action-button" type="button" onClick={retryCharacterDeletion}>
                        Retry character deletion
                      </button>
                    )
                ) : selectingEnemy ? (
                  <div>
                    <div className="battle-action-grid">
                      {battle.enemies.filter((enemy) => enemy.currentHp > 0).map((enemy, index) => (
                        <button
                          className="battle-action-button"
                          key={`${enemy.name}-${index}`}
                          type="button"
                          onClick={() => {
                            if (selectedSkill) {
                              useSelectedSkill(selectedSkill, enemy);
                            } else {
                              setSelectingEnemy(false);
                              attackEnemy(enemy);
                            }
                          }}
                        >
                          {enemy.name}
                        </button>
                      ))}
                    </div>
                    <button
                      className="battle-action-cancel"
                      type="button"
                      onClick={() => {
                        setSelectingEnemy(false);
                        setSelectedSkill(null);
                        setBattleMessage('');
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : selectingAlly ? (
                  <div>
                    <div className="battle-action-grid">
                      {battle.playerCharacters.filter((ally) => ally.currentHp > 0).map((ally, index) => (
                        <button
                          className="battle-action-button"
                          key={`${ally.name}-${index}`}
                          type="button"
                          onClick={() => useSelectedSkill(selectedSkill, ally)}
                        >
                          {ally.name} ({ally.currentHp}/{ally.hp} HP)
                        </button>
                      ))}
                    </div>
                    <button
                      className="battle-action-cancel"
                      type="button"
                      onClick={() => {
                        setSelectingAlly(false);
                        setSelectedSkill(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : selectingSkill ? (
                  <div>
                    <div className="battle-action-grid">
                      {currentTurn.skills.map((skill) => (
                        <OverlayTrigger
                          key={skill.id}
                          placement="top"
                          trigger={['hover', 'focus']}
                          overlay={<Tooltip id={`skill-tooltip-${skill.id}`}>{skill.tooltip}</Tooltip>}
                        >
                          <span
                            className="skill-tooltip-trigger"
                            tabIndex={currentTurn.currentMp < skill.mpCost ? 0 : undefined}
                          >
                            <button
                              className="battle-action-button"
                              type="button"
                              disabled={currentTurn.currentMp < skill.mpCost}
                              onClick={() => selectSkill(skill)}
                            >
                              {skill.name} ({skill.mpCost} MP)
                            </button>
                          </span>
                        </OverlayTrigger>
                      ))}
                    </div>
                    <button
                      className="battle-action-cancel"
                      type="button"
                      onClick={() => setSelectingSkill(false)}
                    >
                      Back
                    </button>
                  </div>
                ) : (
                  <div className="battle-action-grid">
                    <button
                      className="battle-action-button"
                      type="button"
                      disabled={!currentTurn || !battle.playerCharacters.includes(currentTurn)}
                      onClick={() => {
                        setBattleMessage('');
                        setSelectingEnemy(true);
                      }}
                    >
                      Attack
                    </button>
                    <button
                      className="battle-action-button"
                      type="button"
                      disabled={!currentTurn || !battle.playerCharacters.includes(currentTurn)}
                      onClick={defend}
                    >
                      Defend
                    </button>
                    <button
                      className="battle-action-button"
                      type="button"
                      disabled={!currentTurn || !battle.playerCharacters.includes(currentTurn)
                        || currentTurn.skills.length === 0}
                      onClick={() => {
                        setBattleMessage('');
                        setSelectingSkill(true);
                      }}
                    >
                      Skill
                    </button>
                    <button className="battle-action-button" type="button" disabled>Item</button>
                  </div>
                )}
              </div>
            )}
            {!battleStarted && (
              <div className="game-start-actions">
                <button
                  className="game-start-button game-start-button--namarran"
                  type="button"
                  onClick={() => startBattle('namarran-wastes')}
                >
                  Namarran Wastes
                </button>
                <button
                  className="game-start-button game-start-button--barren"
                  type="button"
                  onClick={() => startBattle('barren-peaks')}
                >
                  Barren Peaks
                </button>
              </div>
            )}
          </div>
        </Col>

        {battle && (
          <Col xs={12}>
            <Card as="section" className="content-section turn-order">
              <h2>Turn order</h2>
              {currentTurn && (
                <p className="current-turn" role="status">
                  Current turn: <strong>{currentTurn.name}</strong>
                  <span>
                    {battle.enemies.includes(currentTurn)
                      ? ' Enemy action in progress.'
                      : ' Choose an action above.'}
                  </span>
                </p>
              )}
              <ol className="turn-order-list">
                {battle.getTurnOrder().map((entity, index) => (
                  <li className="turn-order-item" key={`${entity.name}-${index}`}>
                    <div className="turn-order-label">
                      <span>{entity.name}</span>
                      <span>{Math.floor(entity.initiative)} / 1000</span>
                    </div>
                    <div
                      className="initiative-track"
                      role="progressbar"
                      aria-label={`${entity.name} initiative`}
                      aria-valuemin="0"
                      aria-valuemax="1000"
                      aria-valuenow={Math.min(1000, Math.floor(entity.initiative))}
                    >
                      <div
                        className="initiative-fill"
                        style={{ width: `${Math.min(100, (entity.initiative / 1000) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          </Col>
        )}

        <Col xs={12}>
          <Card as="section" className="content-section">
            <h2>{weatherLocation === 'barren-peaks' ? 'Barren Peaks' : 'Namarran Wastes'} Weather{weather ? `: ${weather.description}` : ''}</h2>
            {weather ? (
              <>
                <p>
                  {weather.temperature}°F, feels like {weather.feelsLike}°F,
                  humidity {weather.humidity}%, wind {weather.windSpeed} mph.
                </p>
                <p className="mb-0">
                  Updated {new Date(weather.fetchedAt).toLocaleTimeString()}.
                </p>
              </>
            ) : (
              <p>{weatherError || 'Loading weather...'}</p>
            )}
            {weatherError && weather && <p role="status">{weatherError} Showing the last available update.</p>}
          </Card>
        </Col>

      </Row>
    </div>
  );
}