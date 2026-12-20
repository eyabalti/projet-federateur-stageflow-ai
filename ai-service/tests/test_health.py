
def test_health_endpoint(client):
    """
    Vérifier que le service IA est disponible.

    À ADAPTER : remplacer /health par la véritable route
    de santé de ton application.
    """
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() is not None
