
def test_analyze_empty_body(client):
    """Une requête vide doit être refusée."""

    # À ADAPTER : remplacer par la véritable route.
    response = client.post(
        "/api/v1/analyze",
        json={}
    )

    assert response.status_code == 422


def test_analyze_wrong_content_type(client):
    """Tester une requête qui ne contient pas du JSON."""

    # À ADAPTER : remplacer par la véritable route.
    response = client.post(
        "/api/v1/analyze",
        content="invalid data",
        headers={"Content-Type": "text/plain"}
    )

    assert response.status_code in (400, 422)


def test_unknown_route(client):
    """Vérifier le comportement d'une route inexistante."""

    response = client.get("/route-inexistante")

    assert response.status_code == 404
