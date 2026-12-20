from prefect import flow, task


@task
def download_images():
    print("Telechargement des images StageFlow")


@task
def start_new_version():
    print("Demarrage de la nouvelle version")


@task
def verify_backend():
    print("Verification du Backend")


@task
def verify_frontend():
    print("Verification du Frontend")


@task
def verify_ai():
    print("Verification du service IA")


@task
def activate_new_version():
    print("Activation de la nouvelle version")


@task
def rollback():
    print("Retour vers l'ancienne version")


@flow(name="StageFlow Deployment")
def stageflow_deployment():

    download_images()

    start_new_version()

    verify_backend()

    verify_frontend()

    verify_ai()

    activate_new_version()


if __name__ == "__main__":
    stageflow_deployment()