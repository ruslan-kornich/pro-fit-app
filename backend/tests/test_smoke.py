async def test_registered_user_gets_profile(client, user_headers):
    response = await client.get("/api/users/me", headers=user_headers)

    assert response.status_code == 200, response.text
