// wymagane paczki: express, node-fetch (lub axios), querystring
const express = require('express');
const fetch = require('node-fetch');
const qs = require('querystring');
const app = express();

const CLIENT_ID = 'TWÓJ_CLIENT_ID';
const CLIENT_SECRET = 'TWÓJ_CLIENT_SECRET';
const REDIRECT_URI = 'https://twojadomena.pl/auth/discord/callback';
const BOT_TOKEN = 'TWÓJ_BOT_TOKEN';
const GUILD_ID = 'TWÓJ_GUILD_ID';

app.get('/auth/discord', (req, res) => {
  const url = `https://discord.com/api/oauth2/authorize?${qs.stringify({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: 'identify guilds.join'
  })}`;
  res.redirect(url);
});

app.get('/auth/discord/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).send('No code');

  // zamiana kodu na token
  const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: qs.stringify({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI
    })
  });
  const tokenData = await tokenRes.json();
  const userAccessToken = tokenData.access_token;
  if (!userAccessToken) return res.status(500).send('Token error');

  // pobierz id użytkownika
  const userRes = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${userAccessToken}` }
  });
  const user = await userRes.json();

  // dodaj użytkownika do guild
  const addRes = await fetch(`https://discord.com/api/guilds/${GUILD_ID}/members/${user.id}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bot ${BOT_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ access_token: userAccessToken })
  });

  if (addRes.ok) {
    // opcjonalnie: przypisz rolę (POST /guilds/{guild.id}/members/{user.id}/roles/{role_id})
    return res.redirect('/logged-in'); // albo bezpośrednio na invite
  } else {
    const errText = await addRes.text();
    console.error('Add member error', errText);
    // fallback: przekieruj na zwykły link zaproszenia
    return res.redirect('https://discord.gg/TWOJ_INVITE');
  }
});

app.listen(3000, ()=> console.log('Running'));
