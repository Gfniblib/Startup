import React, { useEffect, useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './app.css';
import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { Alert, Card, Col, Container, Nav, Row } from 'react-bootstrap';
import { Login } from './login/login';
import { Game } from './game/game';
import { GameEvent, GameNotifier } from './game/gameNotifier';
import { Leaderboard } from './leaderboard/leaderboard';
import { Character } from './game/gameComponent';

export default function App() {
  const [accountName, setAccountName] = useState('');
  const [playerCharacter, setPlayerCharacter] = useState(null);
  const [characterSaveError, setCharacterSaveError] = useState('');
  const [playerCount, setPlayerCount] = useState(0);
  const [characterAnnouncement, setCharacterAnnouncement] = useState(null);

  useEffect(() => {
    function handleGameEvent(event) {
      if (event.type === GameEvent.PlayerCount && Number.isInteger(event.value?.count)) {
        setPlayerCount(event.value.count);
      }
      if (
        event.type === GameEvent.CharacterCreated
        && typeof event.value?.player === 'string'
      ) {
        setCharacterAnnouncement({
          message: `${event.value.player} has started their adventure.`,
        });
      }
    }

    GameNotifier.addHandler(handleGameEvent);
    const currentCount = [...GameNotifier.events]
      .reverse()
      .find((event) => event.type === GameEvent.PlayerCount);
    if (currentCount) {
      handleGameEvent(currentCount);
    }
    const latestCharacterAnnouncement = [...GameNotifier.events]
      .reverse()
      .find((event) => event.type === GameEvent.CharacterCreated);
    if (latestCharacterAnnouncement) {
      handleGameEvent(latestCharacterAnnouncement);
    }

    return () => GameNotifier.removeHandler(handleGameEvent);
  }, []);

  useEffect(() => {
    if (!characterAnnouncement) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => setCharacterAnnouncement(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [characterAnnouncement]);

  async function handleAccountAuthenticated(username) {
    setAccountName(username);
    setPlayerCharacter(null);
    setCharacterSaveError('');

    try {
      const response = await fetch('/api/character', { credentials: 'same-origin' });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.msg || 'Unable to load this character.');
      }

      setPlayerCharacter(result.character ? restoreCharacter(result.character) : null);
    } catch (error) {
      setCharacterSaveError(
        error instanceof Error ? error.message : 'Unable to load this character.'
      );
    }
  }

  async function handleCharacterCreated(character) {
    setPlayerCharacter(character);
    setCharacterSaveError('');
    setCharacterAnnouncement({
      message: `${character.name} has started their adventure.`,
    });
    GameNotifier.broadcastEvent(
      character.name,
      GameEvent.CharacterCreated,
      { player: character.name }
    );

    if (!accountName) {
      return;
    }

    try {
      const response = await fetch('/api/character', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ character }),
      });
      const result = response.status === 204 ? {} : await response.json();
      if (!response.ok) {
        throw new Error(result.msg || 'Unable to save this character.');
      }
    } catch (error) {
      setCharacterSaveError(
        error instanceof Error ? error.message : 'Unable to save this character to the account.'
      );
    }
  }

  async function handleCharacterUpdated(character) {
    setPlayerCharacter(character);
    setCharacterSaveError('');

    if (!accountName) {
      return;
    }

    try {
      const response = await fetch('/api/character', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ character }),
      });
      const result = response.status === 204 ? {} : await response.json();
      if (!response.ok) {
        throw new Error(result.msg || 'Unable to save this character.');
      }
    } catch (error) {
      setCharacterSaveError(
        error instanceof Error ? error.message : 'Unable to save this character to the account.'
      );
    }
  }

  async function handleCharacterDefeated(character = playerCharacter, status = 'deleted') {
    if (accountName) {
      try {
        const response = await fetch('/api/character', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ character, status }),
        });
        if (!response.ok) {
          const result = await response.json();
          throw new Error(result.msg || 'Unable to delete this character.');
        }
      } catch (error) {
        setCharacterSaveError(
          error instanceof Error ? error.message : 'Unable to delete this character from the account.'
        );
        return false;
      }
    }

    setPlayerCharacter(null);
    setCharacterSaveError('');
    return true;
  }

  async function handleManualCharacterDeletion() {
    if (!playerCharacter || !accountName) {
      await handleCharacterDefeated();
      return;
    }

    await handleCharacterDefeated(playerCharacter, 'deleted');
  }

  function handleLoggedOut() {
    setAccountName('');
    setPlayerCharacter(null);
    setCharacterSaveError('');
  }

  return (
    <BrowserRouter>
        <div className="body d-flex flex-column min-vh-100">
            <header className="site-header py-3">
                <Container>
                    <Row className="align-items-center gy-3">
                        <Col xs={8} lg={7}>
                            <div className="d-flex flex-column align-items-start gap-3">
                                <div className="d-flex align-items-center gap-2">
                                    <h1 className="h2 mb-0 site-title">Lorebound</h1>
                                    <div className="brand-image-frame">
                                        <img className="brand-image" src="/dogeMorionHat.jpg" alt="Doge Morion Hat" />
                                    </div>
                                </div>
                                <Nav as="nav" aria-label="Main navigation" className="d-flex flex-nowrap gap-2">
                                    <Nav.Link as={NavLink} to="/">Login</Nav.Link>
                                    <Nav.Link as={NavLink} to="/game">Game</Nav.Link>
                                    {accountName && (
                                      <Nav.Link as={NavLink} to="/leaderboard">High Scores</Nav.Link>
                                    )}
                                </Nav>
                            </div>
                        </Col>
                        <Col xs={4} lg={5}>
                            <div className="d-flex flex-column align-items-end text-end gap-2">
                                <p className="tagline mb-0">A roguelike by Andrew Hokanson</p>
                                <a href="https://github.com/Gfniblib/Startup">Github Repository</a>
                            </div>
                        </Col>
                    </Row>
                </Container>
            </header>

            <Container as="main" className="page-content flex-grow-1">
                {characterAnnouncement && (
                    <Alert variant="success" role="status">
                        {characterAnnouncement.message}
                    </Alert>
                )}
                <Row className="gy-3 gx-lg-3 gy-lg-3">
                    <Col xs={12} lg={9} className="order-2 order-lg-1">
                        <Routes>
                            <Route path="/" element={<Login onAccountCreated={handleAccountAuthenticated} />} />
                            <Route
                                path="/game"
                                element={(
                                    <Game
                                        playerCharacter={playerCharacter}
                                        isAuthenticated={Boolean(accountName)}
                                        onCharacterCreated={handleCharacterCreated}
                                        onCharacterUpdated={handleCharacterUpdated}
                                        onCharacterDefeated={handleCharacterDefeated}
                                    />
                                )}
                            />
                            <Route
                                path="/leaderboard"
                                element={accountName ? <Leaderboard /> : <Navigate to="/" replace />}
                            />
                            <Route path="*" element={<NotFound />} />
                        </Routes>
                    </Col>
                    <Col as="aside" xs={12} lg={3} className="order-1 order-lg-2">
                        <Card className="account-panel">
                            <h3 className="h5">Logged in as:</h3>
                            <p className="mb-0">{accountName || 'Guest'}</p>
                            {accountName && (
                                <LogoutButton
                                    onLogout={handleLoggedOut}
                                    onError={setCharacterSaveError}
                                />
                            )}
                            {playerCharacter && (
                                <section className="mt-3 pt-3 border-top" aria-label="Character">
                                    <h3 className="h5">{playerCharacter.name}</h3>
                                    <p className="mb-0">
                                        {playerCharacter.race} {playerCharacter.heroClass}
                                    </p>
                                    <p className="mb-0">Devoted to {playerCharacter.devotion}</p>
                                    <button
                                      className="btn btn-outline-danger mt-3"
                                      type="button"
                                      onClick={handleManualCharacterDeletion}
                                    >
                                      Delete character
                                    </button>
                                </section>
                            )}
                            {characterSaveError && (
                                <p className="text-danger mt-3 mb-0" role="alert">
                                    {characterSaveError}
                                </p>
                            )}
                        </Card>
                    </Col>
                </Row>
            </Container>

            <footer className="site-footer py-3">
                <Container>
                    <div className="d-flex flex-column flex-sm-row justify-content-sm-between align-items-center gap-1">
                        <p className="mb-0">&copy; 2026 Lorebound no copyrights here. No rights reserved.</p>
                        <p className="mb-0">Players online: {playerCount}</p>
                    </div>
                </Container>
            </footer>
        </div>
    </BrowserRouter>
  );
}

function LogoutButton({ onLogout, onError }) {
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function logout() {
    setIsLoggingOut(true);
    onError('');

    try {
      const response = await fetch('/api/auth/logout', {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (!response.ok) {
        throw new Error('Unable to log out. Please try again.');
      }

      onLogout();
      navigate('/', { replace: true });
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Unable to log out. Please try again.');
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <button
      className="btn btn-outline-secondary mt-3"
      type="button"
      onClick={logout}
      disabled={isLoggingOut}
    >
      {isLoggingOut ? 'Logging out...' : 'Log out'}
    </button>
  );
}

function restoreCharacter(savedCharacter) {
  const character = new Character(
    savedCharacter.name,
    savedCharacter.heroClass,
    savedCharacter.race
  );
  Object.assign(character, savedCharacter);
  character.refreshSkills();
  return character;
}

function NotFound() {
  return <div className="text-center">404: Return to sender. Address unknown.</div>;
}